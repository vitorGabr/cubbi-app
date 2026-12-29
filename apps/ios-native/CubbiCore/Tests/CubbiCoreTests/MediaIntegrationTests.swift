import Foundation
#if canImport(FoundationNetworking)
import FoundationNetworking
#endif
@testable import CubbiCore
import XCTest

@MainActor
final class MediaIntegrationTests: XCTestCase {
    func testSignedUploadRetriesOnlySameReservedObjectAndDoesNotSendAppCredentials() async throws {
        let apiTransport = MediaFixtureHTTP([
            .response(try ticketResponse(id: "img-1")),
            .response(try response(makeImage("img-1", position: 0), status: 201))
        ])
        let signed = MediaFixtureSigned([500, 200])
        let (media, _) = try await makeClient(apiTransport, signed: signed)
        let file = try makeFile()
        defer { try? FileManager.default.removeItem(at: file.url) }

        let first = await media.advanceImageUpload(nodeID: "node", file: file)
        XCTAssertEqual(first.failure, .signedPutRejected(500))
        guard case .reserved = first.checkpoint else { return XCTFail("Keep reservation") }
        let second = await media.advanceImageUpload(nodeID: "node", file: file, checkpoint: first.checkpoint)
        XCTAssertNil(second.failure)
        guard case .completed(let image) = second.checkpoint else { return XCTFail("Expected completion") }
        XCTAssertEqual(image.id, "img-1")

        let requests = await apiTransport.requests
        XCTAssertEqual(requests.map { $0.url?.path }, ["/nodes/node/images/uploads", "/nodes/node/images/img-1/complete"])
        let reserveBody = try XCTUnwrap(requests[0].httpBody)
        let reserveFields = try XCTUnwrap(JSONSerialization.jsonObject(with: reserveBody) as? [String: Any])
        XCTAssertEqual(reserveFields["mimeType"] as? String, "image/jpeg")
        XCTAssertEqual(reserveFields["sizeBytes"] as? Int, file.sizeBytes)
        let completeBody = try XCTUnwrap(requests[1].httpBody)
        XCTAssertEqual(try JSONSerialization.jsonObject(with: completeBody) as? [String: String], [:])

        let puts = await signed.requests
        XCTAssertEqual(puts.count, 2)
        XCTAssertEqual(puts[0].url, puts[1].url)
        for put in puts {
            XCTAssertEqual(put.httpMethod, "PUT")
            XCTAssertEqual(put.value(forHTTPHeaderField: "Content-Type"), "image/jpeg")
            XCTAssertNil(put.value(forHTTPHeaderField: "Cookie"))
            XCTAssertNil(put.value(forHTTPHeaderField: "Authorization"))
            XCTAssertNil(put.value(forHTTPHeaderField: "Accept-Language"))
            XCTAssertFalse(put.httpShouldHandleCookies)
        }
    }

    func testAmbiguousCompletionOnlyListsForReconciliationAndNeverRepeatsPOST() async throws {
        let image = makeImage("img-2", position: 0)
        let apiTransport = MediaFixtureHTTP([
            .response(try ticketResponse(id: image.id)),
            .transportFailure,
            .response(try response([NodeImage]())),
            .response(try response([image]))
        ])
        let signed = MediaFixtureSigned([200])
        let (media, _) = try await makeClient(apiTransport, signed: signed)
        let file = try makeFile()
        defer { try? FileManager.default.removeItem(at: file.url) }

        let first = await media.advanceImageUpload(nodeID: "node", file: file)
        XCTAssertEqual(first.failure, .confirmationUncertain)
        let second = await media.advanceImageUpload(nodeID: "node", file: file, checkpoint: first.checkpoint)
        XCTAssertEqual(second.failure, .confirmationUncertain)
        let third = await media.advanceImageUpload(nodeID: "node", file: file, checkpoint: second.checkpoint)
        XCTAssertEqual(third.checkpoint, .completed(image))
        let requests = await apiTransport.requests
        XCTAssertEqual(requests.map(\.httpMethod), ["POST", "POST", "GET", "GET"])
        let puts = await signed.requests
        XCTAssertEqual(puts.count, 1)
    }

    func testReservationResponseLossBlocksBlindReservationRepeat() async throws {
        let apiTransport = MediaFixtureHTTP([.transportFailure])
        let signed = MediaFixtureSigned([])
        let (media, _) = try await makeClient(apiTransport, signed: signed)
        let file = try makeFile()
        defer { try? FileManager.default.removeItem(at: file.url) }

        let first = await media.advanceImageUpload(nodeID: "node", file: file)
        XCTAssertEqual(first.checkpoint, .reservationUncertain)
        let second = await media.advanceImageUpload(nodeID: "node", file: file, checkpoint: first.checkpoint)
        XCTAssertEqual(second.failure, .reservationUncertain)
        let requests = await apiTransport.requests
        XCTAssertEqual(requests.count, 1)
    }

    func testHTTP408ReservationAndSaveRequireReconciliation() async throws {
        let timedOut = HTTPResponse(data: Data(), statusCode: 408)
        let apiTransport = MediaFixtureHTTP([.response(timedOut), .response(timedOut)])
        let signed = MediaFixtureSigned([])
        let (media, _) = try await makeClient(apiTransport, signed: signed)
        let file = try makeFile()
        defer { try? FileManager.default.removeItem(at: file.url) }

        let first = await media.advanceImageUpload(nodeID: "node", file: file)
        XCTAssertEqual(first.checkpoint, .reservationUncertain)
        let retry = await media.advanceImageUpload(nodeID: "node", file: file, checkpoint: first.checkpoint)
        XCTAssertEqual(retry.failure, .reservationUncertain)

        do {
            _ = try await media.savePhotoItems(placeID: "node", items: [
                PhotoCatalogItem(title: "Item", quantity: 1, brand: nil, color: nil, icon: nil)
            ])
            XCTFail("HTTP 408 cannot be treated as a confirmed rejection")
        } catch let failure as MediaFailure {
            XCTAssertEqual(failure, .saveUncertain)
        }

        let requests = await apiTransport.requests
        XCTAssertEqual(requests.map { $0.url?.path }, ["/nodes/node/images/uploads", "/nodes/node/photo-items"])
        let puts = await signed.requests
        XCTAssertTrue(puts.isEmpty)
    }

    func testRejectsAuthorizationHeaderProvidedBySignedTicket() async throws {
        let apiTransport = MediaFixtureHTTP([
            .response(try ticketResponse(id: "img-3", headers: ["Content-Type": "image/jpeg", "Authorization": "bad"]))
        ])
        let signed = MediaFixtureSigned([])
        let (media, _) = try await makeClient(apiTransport, signed: signed)
        let file = try makeFile()
        defer { try? FileManager.default.removeItem(at: file.url) }

        let attempt = await media.advanceImageUpload(nodeID: "node", file: file)
        XCTAssertEqual(attempt.failure, .invalidSignedUpload)
        let puts = await signed.requests
        XCTAssertTrue(puts.isEmpty)
    }

    func testPhotoScanAndReviewPreserveNullsAndDoNotRepeatSaveWithUncertainOutcome() async throws {
        let suggestion = HTTPResponse(
            data: Data(#"{"items":[{"title":"Furadeira","quantity":1,"brand":"Bosch","color":null}]}"#.utf8),
            statusCode: 200
        )
        let apiTransport = MediaFixtureHTTP([
            .response(try ticketResponse(id: "scan-1", scan: true)),
            .response(suggestion),
            .transportFailure
        ])
        let signed = MediaFixtureSigned([200])
        let (media, _) = try await makeClient(apiTransport, signed: signed)
        let file = try makeFile()
        defer { try? FileManager.default.removeItem(at: file.url) }

        let scanned = await media.advancePhotoScan(placeID: "node", file: file)
        guard case .completed(let items) = scanned.checkpoint else { return XCTFail("Expected suggestions") }
        XCTAssertEqual(items.first?.title, "Furadeira")
        let draft = PhotoCatalogDraft(suggestion: items[0])
        let item = try XCTUnwrap(draft.result(locale: "pt-BR"))
        XCTAssertEqual(item.icon, "caixa-de-ferramentas")
        do {
            _ = try await media.savePhotoItems(placeID: "node", items: [item])
            XCTFail("Ambiguous catalog save must not report success")
        } catch let failure as MediaFailure {
            XCTAssertEqual(failure, .saveUncertain)
        }

        let requests = await apiTransport.requests
        XCTAssertEqual(requests.map { $0.url?.path }, [
            "/nodes/node/photo-scans", "/nodes/node/photo-scans/scan-1/suggestions", "/nodes/node/photo-items"
        ])
        XCTAssertNil(requests[1].httpBody)
        XCTAssertEqual(requests[1].timeoutInterval, 60)
        let saveBody = try XCTUnwrap(requests[2].httpBody)
        let fields = try XCTUnwrap(JSONSerialization.jsonObject(with: saveBody) as? [String: Any])
        let saved = try XCTUnwrap((fields["items"] as? [[String: Any]])?.first)
        XCTAssertTrue(saved["color"] is NSNull)
        XCTAssertEqual(saved["brand"] as? String, "Bosch")
        XCTAssertEqual(saved["quantity"] as? Int, 1)
    }

    func testReorderFailureDoesNotAcknowledgeDraftOrderAndRetriesOnlyPUT() async throws {
        let a = makeImage("a", position: 0)
        let b = makeImage("b", position: 1)
        let reordered = [makeImage("b", position: 0), makeImage("a", position: 1)]
        let before = try response([a, b])
        let apiTransport = MediaFixtureHTTP([
            .response(before), .response(before), .response(HTTPResponse(data: Data(), statusCode: 500)),
            .response(before), .response(before), .response(try response(reordered))
        ])
        let signed = MediaFixtureSigned([])
        let (media, _) = try await makeClient(apiTransport, signed: signed)
        var batch = MediaPhotoBatch(images: [a, b])
        batch.makeCover(draftID: "saved-b")
        let first = await batch.commit(nodeID: "node", media: media)
        XCTAssertFalse(first.isEmpty)
        XCTAssertEqual(batch.acknowledgedImages.map(\.id), ["a", "b"])
        let second = await batch.commit(nodeID: "node", media: media)
        XCTAssertTrue(second.isEmpty)
        XCTAssertEqual(batch.acknowledgedImages.map(\.id), ["b", "a"])

        let requests = await apiTransport.requests
        XCTAssertEqual(requests.map(\.httpMethod), ["GET", "GET", "PUT", "GET", "GET", "PUT"])
        let puts = await signed.requests
        XCTAssertTrue(puts.isEmpty)
    }

    func testSessionGenerationChangeBlocksSignedUpload() async throws {
        let apiTransport = MediaFixtureHTTP([])
        let signed = MediaFixtureSigned([])
        let (media, api) = try await makeClient(apiTransport, signed: signed)
        _ = try await api.clearSession()
        let file = try makeFile()
        defer { try? FileManager.default.removeItem(at: file.url) }
        let attempt = await media.advanceImageUpload(nodeID: "node", file: file)
        XCTAssertEqual(attempt.failure, .sessionChanged)
        let requests = await apiTransport.requests
        let puts = await signed.requests
        XCTAssertTrue(requests.isEmpty)
        XCTAssertTrue(puts.isEmpty)
    }

    func testAccountInvalidationDuringSignedPutNeverConfirmsImage() async throws {
        let apiTransport = MediaFixtureHTTP([.response(try ticketResponse(id: "img-logout"))])
        let signed = SuspendedMediaPut()
        let (media, api) = try await makeClient(apiTransport, signed: signed)
        let file = try makeFile()
        defer { try? FileManager.default.removeItem(at: file.url) }

        let transfer = Task { await media.advanceImageUpload(nodeID: "node", file: file) }
        guard await signed.waitForTransfer() else {
            transfer.cancel()
            await signed.finish()
            _ = await transfer.value
            return XCTFail("Signed PUT did not start")
        }
        _ = try await api.clearSession()
        await signed.finish()
        let result = await transfer.value
        XCTAssertEqual(result.failure, .sessionChanged)
        let requests = await apiTransport.requests
        XCTAssertEqual(requests.map { $0.url?.path }, ["/nodes/node/images/uploads"])
    }

    func testCancellationDuringSignedPutDoesNotConfirmImage() async throws {
        let apiTransport = MediaFixtureHTTP([.response(try ticketResponse(id: "img-cancel"))])
        let signed = SuspendedMediaPut()
        let (media, _) = try await makeClient(apiTransport, signed: signed)
        let file = try makeFile()
        defer { try? FileManager.default.removeItem(at: file.url) }

        let transfer = Task { await media.advanceImageUpload(nodeID: "node", file: file) }
        guard await signed.waitForTransfer() else {
            transfer.cancel()
            await signed.finish()
            _ = await transfer.value
            return XCTFail("Signed PUT did not start")
        }
        transfer.cancel()
        await signed.finish()
        let result = await transfer.value
        XCTAssertEqual(result.failure, .cancelled)
        let requests = await apiTransport.requests
        XCTAssertEqual(requests.map { $0.url?.path }, ["/nodes/node/images/uploads"])
    }

    func testCatalogIconGuessMirrorsLocalizedLabelsAndBlankDraftIsNotSaveable() {
        XCTAssertEqual(PhotoCatalogIconGuess.guess(title: "Pilha AA", locale: "pt-BR"), "pilhas")
        XCTAssertEqual(PhotoCatalogIconGuess.guess(title: "Furadeira", locale: "pt-BR"), "caixa-de-ferramentas")
        XCTAssertEqual(PhotoCatalogIconGuess.guess(title: "Drill", locale: "en"), "caixa-de-ferramentas")
        XCTAssertEqual(PhotoCatalogIconGuess.guess(title: "Taladro", locale: "es"), "caixa-de-ferramentas")
        XCTAssertFalse(PhotoCatalogDraft().isSaveable)
    }

    private func makeClient(
        _ transport: MediaFixtureHTTP, signed: any SignedMediaTransport
    ) async throws -> (MediaClient, APIClient) {
        let timestamp = "2026-01-01T00:00:00Z"
        let session = AuthSession(
            user: AuthUser(id: "owner", name: "User", email: "user@example.org",
                           emailVerified: true, createdAt: timestamp, updatedAt: timestamp),
            session: AuthSessionDetails(id: "session", userId: "owner",
                                        expiresAt: "2099-12-31T00:00:00Z", token: "fixture",
                                        createdAt: timestamp, updatedAt: timestamp)
        )
        let store = MediaFixtureStore(StoredAuthState(
            session: session,
            cookies: [SessionCookie(name: "better-auth.session_token", value: fixtureSignedSessionCookie(session.session.token))],
            origin: "https://fixture.example"
        ))
        let api = APIClient(
            config: APIConfiguration(baseURL: try XCTUnwrap(URL(string: "https://fixture.example"))),
            transport: transport,
            sessionStore: store
        )
        _ = try await api.restoreStoredSession()
        let generation = await api.sessionGeneration
        return (MediaClient(api: api, accountID: "owner", expectedGeneration: generation, signedTransport: signed), api)
    }

    private func makeFile() throws -> MediaFile {
        let url = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString + ".jpg")
        let data = Data([0xFF, 0xD8, 0xFF, 0xD9])
        try data.write(to: url)
        return MediaFile(url: url, sizeBytes: data.count)
    }

    private func makeImage(_ id: String, position: Int) -> NodeImage {
        NodeImage(id: id, nodeId: "node", mimeType: "image/jpeg", sizeBytes: 4, position: position,
                  url: "https://object.example/\(id)", urlExpiresAt: "2099-12-31T00:00:00Z",
                  createdAt: "2026-01-01T00:00:00Z")
    }

    private func ticketResponse(
        id: String, scan: Bool = false,
        headers: [String: String] = ["Content-Type": "image/jpeg"]
    ) throws -> HTTPResponse {
        let fields: [String: Any] = [
            (scan ? "scanId" : "imageId"): id,
            "uploadUrl": "https://object.example/\(id)?signed=fixture",
            "method": "PUT",
            "headers": headers,
            "expiresAt": "2099-12-31T00:00:00Z"
        ]
        return HTTPResponse(data: try JSONSerialization.data(withJSONObject: fields), statusCode: 201)
    }

    private func response<T: Encodable>(_ value: T, status: Int = 200) throws -> HTTPResponse {
        HTTPResponse(data: try JSONEncoder().encode(value), statusCode: status)
    }
}

private actor MediaFixtureHTTP: HTTPTransport {
    enum Step: Sendable {
        case response(HTTPResponse)
        case transportFailure
    }

    private var steps: [Step]
    private(set) var requests: [URLRequest] = []

    init(_ steps: [Step]) { self.steps = steps }

    func send(_ request: URLRequest) async throws -> HTTPResponse {
        requests.append(request)
        guard !steps.isEmpty else { throw URLError(.badServerResponse) }
        switch steps.removeFirst() {
        case .response(let result): return result
        case .transportFailure: throw URLError(.timedOut)
        }
    }
}

private actor MediaFixtureSigned: SignedMediaTransport {
    private var statuses: [Int]
    private(set) var requests: [URLRequest] = []

    init(_ statuses: [Int]) { self.statuses = statuses }

    func put(request: URLRequest, file: URL) async throws -> Int {
        requests.append(request)
        guard !statuses.isEmpty else { throw URLError(.badServerResponse) }
        return statuses.removeFirst()
    }
}

private actor SuspendedMediaPut: SignedMediaTransport {
    private var transfer: CheckedContinuation<Int, Never>?
    private var mayFinish = false

    func put(request: URLRequest, file: URL) async throws -> Int {
        if mayFinish { return 200 }
        return await withCheckedContinuation { transfer = $0 }
    }

    func waitForTransfer() async -> Bool {
        for _ in 0..<200 {
            if transfer != nil { return true }
            try? await Task.sleep(nanoseconds: 10_000_000)
        }
        return false
    }

    func finish() {
        mayFinish = true
        transfer?.resume(returning: 200)
        transfer = nil
    }
}

private final class MediaFixtureStore: SessionStore, @unchecked Sendable {
    private let lock = NSLock()
    private var stored: StoredAuthState?

    init(_ stored: StoredAuthState) { self.stored = stored }

    func load() throws -> StoredAuthState? { lock.withLock { stored } }
    func save(_ state: StoredAuthState) throws { lock.withLock { stored = state } }
    func clear() throws { lock.withLock { stored = nil } }
}
