import Foundation
import CubbiCore

enum MediaText {
    static func text(_ key: String, _ values: [String: String] = [:]) -> String {
        var value = NSLocalizedString(key, tableName: "Media", value: portuguese[key] ?? key, comment: "")
        for (name, replacement) in values {
            value = value.replacingOccurrences(of: "{{" + name + "}}", with: replacement)
        }
        return value
    }

    static func count(_ key: String, _ count: Int) -> String {
        text(key + (count == 1 ? "_one" : "_other"), ["count": String(count)])
    }

    static func error(_ failure: MediaFailure) -> String {
        switch failure {
        case .remoteChanged: text("photos.conflict")
        case .reservationUncertain, .confirmationUncertain: text("photos.uncertain")
        case .analysisUncertain: text("catalog.uncertain")
        case .saveUncertain: text("catalog.saveUncertain")
        case .expiredUpload: text("photos.expired")
        case .sessionChanged: text("photos.session")
        case .invalidFile: text("photos.imageTooLarge")
        case .invalidReview: text("catalog.invalid")
        default: text("photos.error")
        }
    }

    private static let portuguese: [String: String] = [
        "cancel": "Cancelar",
        "catalog.addItem": "Adicionar item que faltou",
        "catalog.analyzing": "Identificando itens...",
        "catalog.analyzingHint": "Isso leva alguns segundos.",
        "catalog.cameraHint": "Enquadre tudo o que está guardado",
        "catalog.destination": "Os itens vão para {{place}}",
        "catalog.discard": "Descartar",
        "catalog.discardBody": "Os itens identificados não serão salvos.",
        "catalog.discardTitle": "Descartar itens?",
        "catalog.emptyDescription": "Tente outra foto, mais de perto e com mais luz.",
        "catalog.emptyTitle": "Nenhum item encontrado",
        "catalog.entry": "Adicionar por foto",
        "catalog.error": "Não foi possível concluir a análise.",
        "catalog.found_one": "{{count}} item encontrado",
        "catalog.found_other": "{{count}} itens encontrados",
        "catalog.fromGallery": "Escolher da galeria",
        "catalog.include": "Incluir {{title}}",
        "catalog.invalid": "Corrija os nomes e quantidades dos itens selecionados.",
        "catalog.max": "Selecione no máximo 50 itens de cada vez.",
        "catalog.planRemaining_one": "Seu plano permite mais {{count}} item.",
        "catalog.planRemaining_other": "Seu plano permite mais {{count}} itens.",
        "catalog.quantity": "Quantidade",
        "catalog.quickAction": "Por foto",
        "catalog.retake": "Tirar outra foto",
        "catalog.reviewHint": "Toque no nome para corrigir.",
        "catalog.reviewPlace": "Em {{place}}",
        "catalog.reviewTitle": "Revise os itens",
        "catalog.saveNone": "Selecione itens para salvar",
        "catalog.saveUncertain": "Não foi possível confirmar todos os itens salvos. Volte ao ambiente e confira antes de repetir.",
        "catalog.save_one": "Salvar {{count}} item",
        "catalog.save_other": "Salvar {{count}} itens",
        "catalog.seePlans": "Ver planos",
        "catalog.selectAll": "Marcar todos",
        "catalog.selectNone": "Desmarcar todos",
        "catalog.selectedCount": "{{selected}} de {{total}} selecionados",
        "catalog.takePhoto": "Tirar foto",
        "catalog.tip": "Abra a caixa, gaveta ou prateleira e enquadre tudo numa foto bem iluminada.",
        "catalog.title": "Adicionar por foto",
        "catalog.titlePlaceholder": "Nome do item",
        "catalog.uncertain": "Não foi possível confirmar o resultado; uma nova foto inicia outra análise.",
        "catalog.untitled": "item sem nome",
        "close": "Fechar",
        "photos.addMore": "Adicionar mais fotos",
        "photos.addMorePremium": "Adicionar mais fotos, recurso Premium",
        "photos.addPhoto": "Adicionar foto",
        "photos.addPhotoPremium": "Adicionar foto, recurso Premium",
        "photos.addPhotos": "Adicionar fotos",
        "photos.addPhotosPremium": "Adicionar fotos, recurso Premium",
        "photos.camera": "Câmera",
        "photos.camera.allow": "Permitir câmera",
        "photos.camera.captureFailed": "Não foi possível tirar a foto. Tente novamente.",
        "photos.camera.close": "Fechar câmera",
        "photos.camera.flash": "Flash: {{label}}",
        "photos.camera.flashAuto": "Auto",
        "photos.camera.flashOff": "Desligado",
        "photos.camera.flashOn": "Ligado",
        "photos.camera.flip": "Alternar câmera",
        "photos.camera.gallery": "Escolher da galeria",
        "photos.camera.hint": "Tire uma foto do item",
        "photos.camera.hintPremium": "Tire quantas fotos quiser do item",
        "photos.camera.openFailed": "Não foi possível abrir a câmera. Você pode escolher fotos da galeria.",
        "photos.camera.openSettings": "Abrir ajustes",
        "photos.camera.permissionText": "Autorize a câmera para fotografar o item. Você também pode escolher fotos da galeria.",
        "photos.camera.shoot": "Tirar foto",
        "photos.camera.use_one": "Usar {{count}} foto",
        "photos.camera.use_other": "Usar {{count}} fotos",
        "photos.camera.use_zero": "Usar {{count}} fotos",
        "photos.conflict": "As fotos mudaram em outro dispositivo. Reabra o item e confira a ordem antes de tentar novamente.",
        "photos.countOfMax": "{{current}} de {{max}} fotos",
        "photos.countWithCover_one": "{{count}} foto · é a capa do item",
        "photos.countWithCover_other": "{{count}} fotos · a primeira é a capa",
        "photos.countWithCover_zero": "{{count}} fotos · a primeira é a capa",
        "photos.count_one": "{{count}} foto",
        "photos.count_other": "{{count}} fotos",
        "photos.count_zero": "{{count}} fotos",
        "photos.cover": "CAPA",
        "photos.coverPhoto": "Foto de capa",
        "photos.deleteThisPhoto": "Excluir esta foto",
        "photos.discard": "Descartar",
        "photos.discardBody": "As mudanças nas fotos não serão salvas.",
        "photos.discardTitle": "Descartar alterações?",
        "photos.dragHint": "Segure e arraste para mudar a ordem",
        "photos.empty": "Nenhuma foto ainda",
        "photos.error": "Não foi possível salvar todas as fotos.",
        "photos.expired": "O link de envio expirou. Remova a foto pendente e selecione-a novamente.",
        "photos.featured": "Foto em destaque",
        "photos.finish": "Usar fotos",
        "photos.gallery": "Galeria",
        "photos.galleryUnavailableBody": "Não foi possível abrir a galeria. Tente novamente.",
        "photos.galleryUnavailableTitle": "Galeria indisponível",
        "photos.imageTooLarge": "A imagem deve ter no máximo 10 MB.",
        "photos.itemPhoto": "Foto do item",
        "photos.itemPhotos": "Fotos do item",
        "photos.itemPhotosLabel": "Fotos do item, {{summary}}",
        "photos.keepEditing": "Continuar editando",
        "photos.limitBody": "Cada item guarda até {{max}} fotos.",
        "photos.limitTitle": "Limite de fotos",
        "photos.loadFailed": "Não foi possível carregar as fotos.",
        "photos.manage.gallery": "Galeria",
        "photos.manage.hint": "Toque em uma foto para definir como capa. Segure e arraste para reordenar.",
        "photos.manage.ok": "OK",
        "photos.manage.takePhoto": "Tirar foto",
        "photos.manage.title": "Fotos do item",
        "photos.missingDescription": "Abra o item de novo para continuar com as fotos.",
        "photos.missingTitle": "As fotos não estão mais abertas",
        "photos.more": "Mais",
        "photos.new": "Nova foto",
        "photos.noPhotosYet": "Nenhuma foto ainda",
        "photos.notNow": "Agora não",
        "photos.orGallery": "ou escolher da galeria",
        "photos.pending": "Envio não confirmado",
        "photos.photoNOfItem": "Foto {{current}} de {{total}} do item",
        "photos.pickFromGallery": "Escolher foto da galeria",
        "photos.premium": "PREMIUM",
        "photos.processing": "Preparando fotos…",
        "photos.reload": "Fechar e revisar",
        "photos.removePhoto": "Remover foto",
        "photos.reorder": "Reordenar",
        "photos.retry": "Tentar de novo",
        "photos.saveFailed": "Não foi possível salvar as fotos",
        "photos.saving": "Salvando…",
        "photos.session": "Sua sessão mudou. Reabra o item para continuar.",
        "photos.setAsCover": "Definir como capa",
        "photos.someFailedTitle": "Algumas fotos não foram salvas",
        "photos.stripTitle": "FOTOS DESTE ITEM",
        "photos.takeItemPhoto": "Tirar foto do item",
        "photos.uncertain": "Não foi possível confirmar o envio. Confira as fotos existentes antes de repetir.",
        "photos.uploadIncomplete": "A foto não terminou de enviar. Tente novamente.",
        "photos.uploading": "Enviando {{current}} de {{total}}…",
        "photos.viewPhoto": "Ver esta foto",
        "retry": "Tentar novamente",
        "save": "Salvar",
    ]
}
