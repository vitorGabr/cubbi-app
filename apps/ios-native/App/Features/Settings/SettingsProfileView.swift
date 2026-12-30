import CubbiCore
import SwiftUI

struct SettingsProfileView: View {
    @State private var user: AuthUser
    @State private var name: String
    let auth: AuthService
    let accountID: String
    let generation: UInt64
    @ObservedObject var preferences: SettingsPreferencesModel
    let plan: SettingsPlanSummary?
    let openSubscription: () -> Void
    let signOut: () -> Void
    let beforeAccountDelete: () async -> Void
    let accountDeleted: () -> Void
    let onUserUpdate: (AuthUser) -> Void

    @State private var saving = false
    @State private var saveFailure: String?
    @State private var saved = false
    private var text: SettingsLocalization { .init(language: preferences.resolvedLanguage) }

    init(user: AuthUser, auth: AuthService, accountID: String, generation: UInt64,
         preferences: SettingsPreferencesModel, plan: SettingsPlanSummary?,
         openSubscription: @escaping () -> Void, signOut: @escaping () -> Void,
         beforeAccountDelete: @escaping () async -> Void, accountDeleted: @escaping () -> Void, onUserUpdate: @escaping (AuthUser) -> Void) {
        _user = State(initialValue: user)
        _name = State(initialValue: user.name)
        self.auth = auth
        self.accountID = accountID
        self.generation = generation
        self.preferences = preferences
        self.plan = plan
        self.openSubscription = openSubscription
        self.signOut = signOut
        self.beforeAccountDelete = beforeAccountDelete
        self.accountDeleted = accountDeleted
        self.onUserUpdate = onUserUpdate
    }

    var body: some View {
        Form {
            Section {
                SettingsAvatar(user: user, size: 96)
                    .frame(maxWidth: .infinity)
                    .padding(.vertical, 8)
                    .listRowBackground(Color.clear)
                TextField(text.choose("Nome", "Name", "Nombre"), text: $name)
                    .textContentType(.name)
                    .submitLabel(.done)
                    .disabled(saving)
                    .onSubmit { if hasChanges { Task { await save() } } }
                LabeledContent(text.choose("E-mail", "Email", "Correo electrónico")) {
                    VStack(alignment: .trailing, spacing: 3) {
                        Text(user.email)
                            .foregroundStyle(.secondary)
                        if user.emailVerified {
                            Label(text.choose("Verificado", "Verified", "Verificado"), systemImage: "checkmark.seal.fill")
                                .font(.caption)
                                .foregroundStyle(CubbiColors.success)
                        }
                    }
                }
                if let saveFailure {
                    Text(saveFailure)
                        .font(.footnote)
                        .foregroundStyle(CubbiColors.destructive)
                        .accessibilityAddTraits(.isStaticText)
                }
            }
            Section(text.choose("Plano", "Plan", "Plan")) {
                Button(action: openSubscription) {
                    HStack(spacing: 12) {
                        Image("icon-3d-caixa-aberta-96")
                            .resizable().scaledToFit().frame(width: 44, height: 44)
                            .accessibilityHidden(true)
                        VStack(alignment: .leading, spacing: 4) {
                            Text(plan?.title ?? text.choose("Assinatura", "Subscription", "Suscripción"))
                                .font(CubbiTypography.bodyStrong)
                            if let detail = plan?.detail, !detail.isEmpty {
                                Text(detail).font(.footnote).foregroundStyle(.secondary)
                            }
                            if let memberSince {
                                Text(text.choose("Membro desde", "Member since", "Miembro desde") + " " + memberSince)
                                    .font(.caption)
                                    .foregroundStyle(.secondary)
                            }
                        }
                        Spacer()
                        Image(systemName: "chevron.right")
                            .foregroundStyle(.secondary)
                    }
                }
                .buttonStyle(.plain)
            }
            Section(text.choose("Conta", "Account", "Cuenta")) {
                Button(role: .destructive, action: signOut) {
                    Label(text.choose("Sair da conta", "Sign out", "Cerrar sesión"), systemImage: "rectangle.portrait.and.arrow.right")
                }
                NavigationLink {
                    SettingsDeleteAccountView(
                        auth: auth, accountID: accountID, generation: generation,
                        preferences: preferences, beforeDelete: beforeAccountDelete, onDeleted: accountDeleted
                    )
                } label: {
                    Text(text.choose("Excluir minha conta", "Delete my account", "Eliminar mi cuenta"))
                        .foregroundStyle(CubbiColors.destructive)
                }
            }
        }
        .navigationTitle(text.choose("Perfil", "Profile", "Perfil"))
        .navigationBarTitleDisplayMode(.inline)
        .toolbar {
            ToolbarItem(placement: .confirmationAction) {
                Button(saving ? text.choose("Salvando…", "Saving…", "Guardando…") : text.choose("Salvar", "Save", "Guardar")) {
                    Task { await save() }
                }
                .disabled(!hasChanges || saving)
            }
        }
        .alert(text.choose("Perfil atualizado", "Profile updated", "Perfil actualizado"), isPresented: $saved) {
            Button("OK", role: .cancel) {}
        } message: {
            Text(text.choose("Seu nome foi salvo.", "Your name was saved.", "Tu nombre se guardó."))
        }
    }

    private var trimmedName: String { name.trimmingCharacters(in: .whitespacesAndNewlines) }
    private var hasChanges: Bool { trimmedName != user.name.trimmingCharacters(in: .whitespacesAndNewlines) }

    private var memberSince: String? {
        let decoder = ISO8601DateFormatter()
        decoder.formatOptions = [.withInternetDateTime, .withFractionalSeconds]
        let fractional = decoder.date(from: user.createdAt)
        decoder.formatOptions = [.withInternetDateTime]
        guard let date = fractional ?? decoder.date(from: user.createdAt) else { return nil }
        let formatter = DateFormatter()
        formatter.locale = preferences.locale
        formatter.setLocalizedDateFormatFromTemplate("MMMM yyyy")
        return formatter.string(from: date)
    }

    private func save() async {
        guard hasChanges, !saving else { return }
        guard trimmedName.count >= 2 else {
            saveFailure = text.choose("Informe pelo menos dois caracteres.", "Enter at least two characters.", "Introduce al menos dos caracteres.")
            return
        }
        saving = true
        saveFailure = nil
        defer { saving = false }
        do {
            let updated = try await auth.updateName(trimmedName, accountID: accountID, expectedGeneration: generation)
            guard !Task.isCancelled, updated.user.id == accountID else { return }
            user = updated.user
            name = updated.user.name
            onUserUpdate(updated.user)
            saved = true
            CubbiHaptics.success()
        } catch is CancellationError {
            return
        } catch {
            saveFailure = text.choose("Não foi possível salvar seu nome.", "Could not save your name.", "No se pudo guardar tu nombre.")
        }
    }
}

private struct SettingsDeleteAccountView: View {
    let auth: AuthService
    let accountID: String
    let generation: UInt64
    @ObservedObject var preferences: SettingsPreferencesModel
    let beforeDelete: () async -> Void
    let onDeleted: () -> Void
    @Environment(\.openURL) private var openURL
    @State private var confirmation = false
    @State private var deleting = false
    @State private var failure: String?
    private var text: SettingsLocalization { .init(language: preferences.resolvedLanguage) }

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 18) {
                Text(text.choose("A exclusão é permanente.", "Deletion is permanent.", "La eliminación es permanente."))
                    .font(CubbiTypography.title)
                    .accessibilityAddTraits(.isHeader)
                Text(text.choose(
                    "Vamos excluir sua conta, seus ambientes, itens, fotos e lembretes. Você será desconectado de todos os dispositivos e não poderá recuperar esses dados.",
                    "We will delete your account, spaces, items, photos and reminders. You'll be signed out on all devices and won't be able to recover that data.",
                    "Eliminaremos tu cuenta, ambientes, objetos, fotos y recordatorios. Cerrarás sesión en todos los dispositivos y no podrás recuperar esos datos."
                ))
                CubbiCard {
                    VStack(alignment: .leading, spacing: 10) {
                        Text(text.choose("Tem uma assinatura ativa?", "Have an active subscription?", "¿Tienes una suscripción activa?"))
                            .font(CubbiTypography.bodyStrong)
                        Text(text.choose(
                            "Excluir a conta não cancela a cobrança da App Store ou Google Play. Cancele a assinatura na loja para evitar novas cobranças.",
                            "Deleting your account doesn't cancel App Store or Google Play charges. Cancel your subscription in the store to avoid future charges.",
                            "Eliminar la cuenta no cancela los cargos de App Store o Google Play. Cancela la suscripción en la tienda para evitar cargos futuros."
                        ))
                        .font(.subheadline)
                        Button(text.choose("Gerenciar assinatura na loja", "Manage subscription in the store", "Gestionar suscripción en la tienda")) {
                            if let url = URL(string: "https://apps.apple.com/account/subscriptions") { openURL(url) }
                        }
                        .buttonStyle(.bordered)
                    }
                }
                if let failure {
                    Text(failure)
                        .font(.footnote)
                        .foregroundStyle(CubbiColors.destructive)
                }
                Button(role: .destructive) { confirmation = true } label: {
                    HStack {
                        if deleting { ProgressView().accessibilityHidden(true) }
                        Text(text.choose("Excluir minha conta", "Delete my account", "Eliminar mi cuenta"))
                    }
                    .frame(maxWidth: .infinity, minHeight: 44)
                }
                .buttonStyle(.borderedProminent)
                .tint(CubbiColors.destructive)
                .disabled(deleting)
            }
            .padding(20)
        }
        .background(CubbiColors.inset)
        .navigationTitle(text.choose("Excluir conta", "Delete account", "Eliminar cuenta"))
        .navigationBarTitleDisplayMode(.inline)
        .confirmationDialog(
            text.choose("Excluir sua conta definitivamente?", "Permanently delete your account?", "¿Eliminar tu cuenta definitivamente?"),
            isPresented: $confirmation, titleVisibility: .visible
        ) {
            Button(text.choose("Excluir conta", "Delete account", "Eliminar cuenta"), role: .destructive) {
                Task { await delete() }
            }
            Button(text.choose("Cancelar", "Cancel", "Cancelar"), role: .cancel) {}
        } message: {
            Text(text.choose(
                "Seus ambientes, itens, fotos e lembretes serão excluídos. Esta ação não pode ser desfeita.",
                "Your spaces, items, photos and reminders will be deleted. This cannot be undone.",
                "Se eliminarán tus ambientes, objetos, fotos y recordatorios. Esta acción no se puede deshacer."
            ))
        }
    }

    private func delete() async {
        guard !deleting else { return }
        deleting = true
        failure = nil
        defer { deleting = false }
        do {
            await beforeDelete()
            try Task.checkCancellation()
            try await auth.deleteAccount(confirmation: preferences.resolvedLanguage.accountDeletionWord,
                                         accountID: accountID, expectedGeneration: generation)
            onDeleted()
        } catch let error as APIError where error.statusCode == 409 {
            failure = text.choose("Entre novamente com Apple e volte aqui para excluir sua conta.",
                                   "Sign in with Apple again, then return here to delete your account.",
                                   "Inicia sesión con Apple de nuevo y vuelve aquí para eliminar tu cuenta.")
        } catch is CancellationError {
            return
        } catch {
            failure = text.choose("Não foi possível concluir a exclusão. Verifique sua conexão e tente novamente.",
                                   "Could not complete deletion. Check your connection and try again.",
                                   "No se pudo completar la eliminación. Comprueba tu conexión e inténtalo de nuevo.")
        }
    }
}
