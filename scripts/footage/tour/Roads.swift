import Foundation
import GameCore

// The first district has four 4x3 maps, with no linked gears or fixed bridges.
struct Road: Encodable {
    let title: String
    let tiles: [Int]
    let fixed, houses: [Int]
    let source: Int
}

let district = (0..<4).map { i in
    let map = LanternMap(stage:i)
    precondition(map.width == 4 && map.height == 3 && map.gears.isEmpty && map.bridges.isEmpty)
    return Road(title: map.title, tiles: map.opening, fixed: map.fixed.sorted(), houses: map.houses, source: map.source)
}
let encoder = JSONEncoder()
encoder.outputFormatting = [.sortedKeys]
print("// GameCore LanternMap, district one. Export with scripts/footage/tour/Roads.swift.")
print("window.roads = " + String(decoding: try encoder.encode(district), as: UTF8.self) + ";")
