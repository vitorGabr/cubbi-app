import Foundation

public struct PhotoCatalogDraft: Identifiable, Equatable, Sendable {
    public let id: UUID
    public var title: String
    public var quantity: Int
    public let brand: String?
    public let color: String?
    public var selected: Bool

    public init(suggestion: PhotoCatalogSuggestion) {
        id = UUID()
        title = suggestion.title
        quantity = min(max(1, suggestion.quantity), MediaClient.maximumQuantity)
        brand = suggestion.brand
        color = suggestion.color
        selected = true
    }

    public init() {
        self.init(suggestion: PhotoCatalogSuggestion(title: "", quantity: 1, brand: nil, color: nil))
    }

    public var isSaveable: Bool {
        selected && !title.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty
    }

    public func result(locale: String) -> PhotoCatalogItem? {
        guard isSaveable else { return nil }
        let icon = PhotoCatalogIconGuess.guess(title: title, locale: locale)
        return PhotoCatalogItem(title: title, quantity: quantity, brand: brand, color: color,
                                icon: icon == PhotoCatalogIconGuess.defaultIcon ? nil : icon)
    }
}

public enum PhotoCatalogIconGuess {
    public static let defaultIcon = "caixa-aberta"

    private struct Entry: Sendable {
        let name: String
        let label: String
        let suggestions: [String]
    }

    public static func guess(title: String, locale: String) -> String {
        let entries: [Entry]
        if locale.lowercased().hasPrefix("en") {
            entries = english
        } else if locale.lowercased().hasPrefix("es") {
            entries = spanish
        } else {
            entries = portuguese
        }
        let titleWords = words(title)

        func matches(_ text: String) -> Bool {
            words(text).contains { candidate in
                titleWords.contains { word in
                    let count = min(word.count, candidate.count, 5)
                    return count < 5 ? word == candidate : word.prefix(count) == candidate.prefix(count)
                }
            }
        }

        return entries.first(where: { matches($0.label) })?.name
            ?? entries.first(where: { $0.suggestions.contains(where: matches) })?.name
            ?? defaultIcon
    }

    private static func words(_ value: String) -> [String] {
        let normalized = value.folding(options: .diacriticInsensitive, locale: Locale(identifier: "en_US_POSIX")).lowercased()
        let separators = CharacterSet(charactersIn: "abcdefghijklmnopqrstuvwxyz0123456789").inverted
        return normalized.components(separatedBy: separators).filter { $0.count >= 4 }
    }

    private static let portuguese: [Entry] = [
        .init(name: "chave", label: "Chave", suggestions: ["Chaves de casa", "Chaves do carro", "Chaves reserva", "Chaves do portão"]),
        .init(name: "fone-de-ouvido", label: "Fone de ouvido", suggestions: ["Fone de ouvido", "Fone bluetooth", "Fone do trabalho"]),
        .init(name: "livro", label: "Livro", suggestions: ["Livro", "Caderno", "Agenda"]),
        .init(name: "caixa-de-ferramentas", label: "Ferramentas", suggestions: ["Caixa de ferramentas", "Furadeira", "Kit de parafusos"]),
        .init(name: "mochila", label: "Mochila", suggestions: ["Mochila", "Mochila de viagem", "Bolsa"]),
        .init(name: "mala-de-viagem", label: "Mala", suggestions: ["Mala grande", "Mala de mão", "Mala de bordo"]),
        .init(name: "caixa-aberta", label: "Caixa", suggestions: ["Caixa de lembranças", "Caixa de cabos", "Caixa de fotos"]),
        .init(name: "pilhas", label: "Pilhas", suggestions: ["Pilhas", "Pilhas AA", "Pilhas recarregáveis"]),
        .init(name: "controle-remoto", label: "Controle remoto", suggestions: ["Controle da TV", "Controle do ar", "Controle do portão"]),
        .init(name: "carregador", label: "Carregador", suggestions: ["Carregador do celular", "Carregador do notebook", "Cabo USB"]),
        .init(name: "camera", label: "Câmera", suggestions: ["Câmera", "Câmera fotográfica", "Lente da câmera"]),
        .init(name: "lanterna", label: "Lanterna", suggestions: ["Lanterna", "Lanterna de emergência"]),
        .init(name: "chave-de-boca", label: "Chave de boca", suggestions: ["Chave de boca", "Chave inglesa", "Jogo de chaves"]),
        .init(name: "tesoura", label: "Tesoura", suggestions: ["Tesoura", "Tesoura de cozinha", "Estilete"]),
        .init(name: "kit-de-costura", label: "Kit de costura", suggestions: ["Kit de costura", "Linhas e agulhas", "Botões"]),
        .init(name: "guarda-chuva", label: "Guarda-chuva", suggestions: ["Guarda-chuva", "Capa de chuva"]),
        .init(name: "carro", label: "Carro", suggestions: ["Documento do carro", "Estepe", "Macaco do carro"]),
        .init(name: "tenis", label: "Tênis", suggestions: ["Tênis de corrida", "Tênis branco", "Chinelo"]),
        .init(name: "oculos", label: "Óculos", suggestions: ["Óculos de sol", "Óculos de grau", "Óculos reserva"]),
        .init(name: "documentos", label: "Documentos", suggestions: ["Passaporte", "Documentos", "Certidões"]),
        .init(name: "remedios", label: "Remédios", suggestions: ["Remédios", "Caixa de remédios", "Vitaminas"]),
        .init(name: "panela", label: "Panela", suggestions: ["Panela de pressão", "Frigideira", "Forma de bolo"]),
        .init(name: "cabide", label: "Cabide", suggestions: ["Cabides", "Roupa de festa", "Casaco de inverno"]),
        .init(name: "bloco-de-notas", label: "Bloco de notas", suggestions: ["Bloco de notas", "Post-its", "Caderno de receitas"]),
        .init(name: "lapis", label: "Lápis", suggestions: ["Lápis", "Canetas", "Estojo"]),
        .init(name: "cama", label: "Cama", suggestions: ["Roupa de cama", "Travesseiro extra", "Edredom"]),
        .init(name: "sofa", label: "Sofá", suggestions: ["Manta do sofá", "Almofadas", "Capa do sofá"]),
    ]

    private static let english: [Entry] = [
        .init(name: "chave", label: "Key", suggestions: ["House keys", "Car keys", "Spare keys", "Gate keys"]),
        .init(name: "fone-de-ouvido", label: "Headphones", suggestions: ["Headphones", "Bluetooth earbuds", "Work headset"]),
        .init(name: "livro", label: "Book", suggestions: ["Book", "Notebook", "Planner"]),
        .init(name: "caixa-de-ferramentas", label: "Tools", suggestions: ["Toolbox", "Drill", "Screw kit"]),
        .init(name: "mochila", label: "Backpack", suggestions: ["Backpack", "Travel backpack", "Bag"]),
        .init(name: "mala-de-viagem", label: "Suitcase", suggestions: ["Large suitcase", "Hand luggage", "Carry-on"]),
        .init(name: "caixa-aberta", label: "Box", suggestions: ["Memory box", "Cable box", "Photo box"]),
        .init(name: "pilhas", label: "Batteries", suggestions: ["Batteries", "AA batteries", "Rechargeable batteries"]),
        .init(name: "controle-remoto", label: "Remote control", suggestions: ["TV remote", "AC remote", "Gate remote"]),
        .init(name: "carregador", label: "Charger", suggestions: ["Phone charger", "Laptop charger", "USB cable"]),
        .init(name: "camera", label: "Camera", suggestions: ["Camera", "Photo camera", "Camera lens"]),
        .init(name: "lanterna", label: "Flashlight", suggestions: ["Flashlight", "Emergency flashlight"]),
        .init(name: "chave-de-boca", label: "Wrench", suggestions: ["Wrench", "Adjustable wrench", "Wrench set"]),
        .init(name: "tesoura", label: "Scissors", suggestions: ["Scissors", "Kitchen scissors", "Box cutter"]),
        .init(name: "kit-de-costura", label: "Sewing kit", suggestions: ["Sewing kit", "Needles and thread", "Buttons"]),
        .init(name: "guarda-chuva", label: "Umbrella", suggestions: ["Umbrella", "Raincoat"]),
        .init(name: "carro", label: "Car", suggestions: ["Car documents", "Spare tire", "Car jack"]),
        .init(name: "tenis", label: "Sneakers", suggestions: ["Running shoes", "White sneakers", "Flip-flops"]),
        .init(name: "oculos", label: "Glasses", suggestions: ["Sunglasses", "Prescription glasses", "Spare glasses"]),
        .init(name: "documentos", label: "Documents", suggestions: ["Passport", "Documents", "Certificates"]),
        .init(name: "remedios", label: "Medicine", suggestions: ["Medicine", "Medicine box", "Vitamins"]),
        .init(name: "panela", label: "Pot", suggestions: ["Pressure cooker", "Frying pan", "Cake pan"]),
        .init(name: "cabide", label: "Hanger", suggestions: ["Hangers", "Party outfit", "Winter coat"]),
        .init(name: "bloco-de-notas", label: "Notepad", suggestions: ["Notepad", "Sticky notes", "Recipe notebook"]),
        .init(name: "lapis", label: "Pencil", suggestions: ["Pencil", "Pens", "Pencil case"]),
        .init(name: "cama", label: "Bed", suggestions: ["Bed sheets", "Extra pillow", "Duvet"]),
        .init(name: "sofa", label: "Sofa", suggestions: ["Sofa blanket", "Cushions", "Sofa cover"]),
    ]

    private static let spanish: [Entry] = [
        .init(name: "chave", label: "Llave", suggestions: ["Llaves de casa", "Llaves del coche", "Llaves de repuesto", "Llaves del portón"]),
        .init(name: "fone-de-ouvido", label: "Auriculares", suggestions: ["Auriculares", "Auriculares bluetooth", "Auriculares del trabajo"]),
        .init(name: "livro", label: "Libro", suggestions: ["Libro", "Cuaderno", "Agenda"]),
        .init(name: "caixa-de-ferramentas", label: "Herramientas", suggestions: ["Caja de herramientas", "Taladro", "Kit de tornillos"]),
        .init(name: "mochila", label: "Mochila", suggestions: ["Mochila", "Mochila de viaje", "Bolso"]),
        .init(name: "mala-de-viagem", label: "Maleta", suggestions: ["Maleta grande", "Maleta de mano", "Equipaje de cabina"]),
        .init(name: "caixa-aberta", label: "Caja", suggestions: ["Caja de recuerdos", "Caja de cables", "Caja de fotos"]),
        .init(name: "pilhas", label: "Pilas", suggestions: ["Pilas", "Pilas AA", "Pilas recargables"]),
        .init(name: "controle-remoto", label: "Control remoto", suggestions: ["Control de la TV", "Control del aire", "Control del portón"]),
        .init(name: "carregador", label: "Cargador", suggestions: ["Cargador del celular", "Cargador del portátil", "Cable USB"]),
        .init(name: "camera", label: "Cámara", suggestions: ["Cámara", "Cámara fotográfica", "Lente de la cámara"]),
        .init(name: "lanterna", label: "Linterna", suggestions: ["Linterna", "Linterna de emergencia"]),
        .init(name: "chave-de-boca", label: "Llave fija", suggestions: ["Llave fija", "Llave inglesa", "Juego de llaves"]),
        .init(name: "tesoura", label: "Tijeras", suggestions: ["Tijeras", "Tijeras de cocina", "Cúter"]),
        .init(name: "kit-de-costura", label: "Kit de costura", suggestions: ["Kit de costura", "Hilos y agujas", "Botones"]),
        .init(name: "guarda-chuva", label: "Paraguas", suggestions: ["Paraguas", "Impermeable"]),
        .init(name: "carro", label: "Coche", suggestions: ["Documentos del coche", "Rueda de repuesto", "Gato del coche"]),
        .init(name: "tenis", label: "Zapatillas", suggestions: ["Zapatillas de correr", "Zapatillas blancas", "Chanclas"]),
        .init(name: "oculos", label: "Gafas", suggestions: ["Gafas de sol", "Gafas graduadas", "Gafas de repuesto"]),
        .init(name: "documentos", label: "Documentos", suggestions: ["Pasaporte", "Documentos", "Certificados"]),
        .init(name: "remedios", label: "Medicamentos", suggestions: ["Medicamentos", "Botiquín", "Vitaminas"]),
        .init(name: "panela", label: "Olla", suggestions: ["Olla a presión", "Sartén", "Molde para pastel"]),
        .init(name: "cabide", label: "Percha", suggestions: ["Perchas", "Ropa de fiesta", "Abrigo de invierno"]),
        .init(name: "bloco-de-notas", label: "Bloc de notas", suggestions: ["Bloc de notas", "Post-its", "Cuaderno de recetas"]),
        .init(name: "lapis", label: "Lápiz", suggestions: ["Lápiz", "Bolígrafos", "Estuche"]),
        .init(name: "cama", label: "Cama", suggestions: ["Ropa de cama", "Almohada extra", "Edredón"]),
        .init(name: "sofa", label: "Sofá", suggestions: ["Manta del sofá", "Cojines", "Funda del sofá"]),
    ]

}
