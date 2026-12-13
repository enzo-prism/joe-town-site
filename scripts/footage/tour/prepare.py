"""Adapt only the offscreen QA camera and frame writer in a scratch build."""
import sys
from pathlib import Path

source, dest = map(Path, sys.argv[1:])
s = source.read_text().replace("width: 1280, height: 800", "width: 960, height: 540")
s = s.replace("min(120, v)", "min(400, v)")
s = s.replace("max(1, min(400, v))", "max(1, min(120, v))", 1)
# Reuse the scene setup and battle fixtures from the game's QA tool.
s = s.replace("public enum VillageSnapshotQA {", """@main public enum VillageSnapshotQA {
    public static func main() {
        run(arguments: CommandLine.arguments)
    }""")
s = s.replace("using: .png, properties: [:]", "using: .jpeg, properties: [.compressionFactor:0.97]")
pos = s.index("        if isShowcase {")
s = s[:pos]+"""
        func shoot(_ scene: SKScene) {
            let dir = URL(fileURLWithPath: outPath)
            try! FileManager.default.createDirectory(at: dir, withIntermediateDirectories: true)
            let lens = arguments[arguments.firstIndex(of: "--path")!+1].split(separator: ",").map { Double($0)! }
            func aim(_ t: Double) {
                scene.camera?.removeAllActions()
                let x = lens[0]+t*(lens[3]-lens[0]), y = lens[1]+t*(lens[4]-lens[1])
                scene.camera?.position = VillageIsoProjection.screenPoint(tileX:x, tileY:y)
                scene.camera?.setScale(lens[2]+t*(lens[5]-lens[2]))
            }
            aim(0)
            _ = skView.texture(from:scene)
            RunLoop.main.run(until: Date().addingTimeInterval(isBattle ? 0.10 : 0.65))
            let start = CACurrentMediaTime()
            for i in 0..<frameCount {
                RunLoop.main.run(until: Date().addingTimeInterval(max(0.001, start+Double(i)/24-CACurrentMediaTime())))
                aim((1-cos(.pi*Double(i)/Double(frameCount-1)))/2)
                autoreleasepool {
                    writeFrame(scene,to:dir.appendingPathComponent(String(format:"%04d.jpg",i)).path)
                }
            }
            print("Frames",frameCount,"seconds",CACurrentMediaTime()-start)
        }
""" + s[pos:]
for scene in ('bScene','vScene'):
    start = s.index('            applyCameraOverrides('+scene+')')
    end = s.index('\n        }',start)
    s = s[:start] + '            shoot('+scene+')' +s[end:]
dest.write_text(s)
