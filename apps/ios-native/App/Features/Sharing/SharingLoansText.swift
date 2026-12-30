import Foundation

enum SharingLoansText {
    static func text(_ key: String, _ values: [String: String] = [:]) -> String {
        var result = CubbiLocalization.table(key, table: "SharingLoans", fallback: portuguese[key] ?? key)
        for (name, value) in values {
            result = result.replacingOccurrences(of: "{{" + name + "}}", with: value)
        }
        return result
    }

    private static let portuguese: [String: String] = [
        "activity.title": "Atividade",
        "activity.recent": "Atividade recente",
        "activity.none": "Nenhuma atividade disponível",
        "activity.seeAll": "Ver toda a atividade",
        "activity.more": "Carregar mais",
        "activity.limit": "Até 50 atividades recentes",
        "activity.retry": "Não foi possível carregar a atividade. Tentar novamente",
        "overview.rooms": "{{shared}} de {{total}} ambientes compartilhados",
        "overview.loans": "Empréstimos",
        "overview.loanCounts": "{{out}} em andamento · {{overdue}} atrasados",
        "overview.loanUnavailable": "Conteúdo indisponível",
        "overview.loanOpen": "Ver empréstimos",
        "requests.latest": "Pergunta em aberto",
        "requests.askedBy": "{{name}} · {{date}}",
        "requests.iKnow": "Eu sei",
        "requests.seeAnswer": "Ver resposta",
        "requests.seeRequest": "Ver pergunta",
        "requests.ask": "Onde está um item?",
        "loans.lentCount": "Emprestei · {{count}}",
        "loans.borrowedCount": "Recebi · {{count}}",
        "loans.openItem": "Abrir item",
        "loans.openFailed": "Não foi possível confirmar o acesso a este item. Atualize e tente novamente.",
        "loans.lend": "Emprestar item",
        "picker.title": "Escolher item",
        "picker.search": "Buscar item",
        "picker.recent": "Itens recentes",
        "picker.none": "Nenhum item encontrado",
        "picker.more": "Carregar mais resultados",
        "picker.local": "Resultados do dispositivo. A conexão será verificada antes de selecionar.",
        "picker.retry": "Tentar novamente",
        "picker.selectFailed": "Não foi possível confirmar que este item está disponível no seu inventário.",
        "close": "Fechar"
    ]
}
