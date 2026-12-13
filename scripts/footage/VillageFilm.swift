import AppKit
import Foundation
import GameCore
import GamePersistence
import GameRenderer
import SpriteKit
@main @MainActor enum Film {
 static func main() throws {
   _ = NSApplication.shared
   NSApp.setActivationPolicy(.prohibited)
   let output = URL(fileURLWithPath:CommandLine.arguments[1],isDirectory:true)
   try FileManager.default.createDirectory(at:output,withIntermediateDirectories:true)
   let store = VillageSaveStore(directory: output.appendingPathComponent("qa"))
   let controller = VillageController(store:store,engine:VillageEngine.newVillage(now:1000000,seed:42))
   controller.stopSimulationTimer()
   let size = CGSize(width: 800,height: 450)
   let sk = SKView(frame:CGRect(origin:.zero,size:size))
   let win=NSWindow(contentRect:CGRect(origin:CGPoint(x:-4000,y:-4000),size:size),styleMask:[.borderless],backing:.buffered,defer:false)
   win.contentView=sk
   win.orderBack(nil)
   let scene=VillageScene(size:size,controller:controller)
   sk.presentScene(scene)
   scene.syncFromController(force:true)
   scene.camera?.setScale(1.20)
   scene.camera?.position = VillageIsoProjection.screenPoint(tileX:18,tileY:18)
   _=sk.texture(from:scene)
   RunLoop.main.run(until:Date().addingTimeInterval(0.12))
   let time=CACurrentMediaTime()
   let frames=Int(CommandLine.arguments[2])!
   for i in 0..<frames {
      RunLoop.main.run(until:Date().addingTimeInterval(max(0.003,Double(i)/24+0.12+time-CACurrentMediaTime())))
      let t=(1-cos(.pi*min(1,Double(i)/131)))*0.5
      scene.camera?.setScale(1.20-0.62*t)
      scene.camera?.position = CGPoint(x: t * -6, y: 49*t)
      try autoreleasepool {
       let img=sk.texture(from:scene)!.cgImage()
       let rep=NSBitmapImageRep(cgImage:img)
       let path=output.appendingPathComponent(String(format:"%04d.jpg",i))
       try rep.representation(using:.jpeg,properties:[.compressionFactor:0.977])!.write(to:path)
      }
   }
   print(frames,CACurrentMediaTime()-time)
   withExtendedLifetime(win){}
 }
}
