#!/bin/bash
# Supply the game checkout with its matching release build and an empty scratch directory.
set -eu
game="$1"
temp="$2"
src="$game/Sources/GameRenderer/Village"
mkdir -p "$temp/rig"
sed '/^extension VillageResources/,$d' "$src/TailorShelf.swift" > "$temp/Sets.swift"
sed -e '/    let cast = /,/    for (i, set) in TailorSet.featured.enumerated() {/c\
    for (i, set) in TailorSet.featured.enumerated() {
' scripts/footage/candy/Cast.swift > "$temp/Season.swift"
swiftc -O -parse-as-library -target arm64-apple-macosx14.0 -I "$game/.build/release" "$temp/Season.swift" "$temp/Sets.swift" "$src/JoeRig.swift" "$src/JoeStudio.swift" "$src/JoeWinterStudio.swift" "$game/.build/release/GameCore.o" -o "$temp/poses"
"$temp/poses" "$temp/rig"
