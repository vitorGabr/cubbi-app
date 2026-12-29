// swift-tools-version: 6.1
import PackageDescription

let package = Package(
    name: "CubbiCore",
    platforms: [.iOS("16.4"), .macOS(.v14)],
    products: [.library(name: "CubbiCore", targets: ["CubbiCore"])],
    dependencies: [
        .package(url: "https://github.com/groue/GRDB.swift.git", exact: "7.12.1")
    ],
    targets: [
        .target(name: "CubbiCore", dependencies: [.product(name: "GRDB", package: "GRDB.swift")]),
        .testTarget(name: "CubbiCoreTests", dependencies: ["CubbiCore"])
    ],
    swiftLanguageModes: [.v6]
)
