import Foundation
import GameCore

let catalog: [[String: Any]] = VillageCampaignCatalog.chapters.map { chapter in
    let terrain = ChapterBiome.forChapter(chapter.id)
    let forts: [[String:Any]] = chapter.villages.map {
        ["id": $0.id, "name": $0.name, "hall": $0.townHallLevel,
         "gold": $0.rewardGold, "corn": $0.rewardCorn, "relics": $0.rewardRelics]
    }
    return ["title": chapter.name, "clan": chapter.animalClan, "forts": forts,
            "boss": VillageCampaignCatalog.bossTitle(forChapter: chapter.id),
            "biome": terrain.displayName, "effect": terrain.tacticalModifierSummary]
}
precondition(catalog.count == 20)
print("window.campaign = " + String(decoding: try JSONSerialization.data(withJSONObject: catalog, options: [.sortedKeys]), as: UTF8.self) + ";")
