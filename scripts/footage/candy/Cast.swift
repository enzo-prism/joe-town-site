import AppKit
import GameCore

// Link the game’s JoeRig, JoeStudio and TailorSet (catalog portion only).
@main @MainActor enum Cast {
  static func main() throws {
    let dir = URL(fileURLWithPath:CommandLine.arguments[1], isDirectory:true)
    func save(_ image:CGImage?, _ file:String) {
      try! NSBitmapImageRep(cgImage:image!).representation(using:.png, properties:[:])!
        .write(to:dir.appendingPathComponent(file+".png"))
    }
    let cast = [
      JoeRig(look:.init(plumage:.plumageGolden, hat:.hatAviator, neck:.neckBandana, clothes:.coatPilot)),
      JoeRig(look:.init(neck:.neckScarf, clothes:.coatDenim)),
      JoeRig(look:.init(plumage:.plumageRose, hat:.hatFlowers, clothes:.coatPetal)),
      JoeRig(look:.init()),
      JoeRig(look:.init(plumage:.plumageSky,hat:.hatStraw,neck:.neckScarf,eyes:.eyesRound)),
      JoeRig(look:.init(plumage:.plumageGolden, hat:.hatCrown, clothes:.coatPrince))
    ]
    for (i, rig) in cast.enumerated() {
      let yaw:Float = [0.53,-0.25,-0.52,0.48,0.56,-0.5][i]
      save(rig.portrait(cell:820,yaw:yaw), "lead\(i)")
      save(rig.portrait(cell:820,yaw:yaw,time:0.255,greeting:.wave), "hi\(i)")
      if i<3 {
        for t in 0..<24 {autoreleasepool{
          save(rig.portrait(cell:464,yaw:yaw,time:Float(t)/19,greeting:[JoeGreeting.twirl,.wave,.bow][i]), "hello\(i)-\(t)")
        }}
      }
    }
    for (i, set) in TailorSet.featured.enumerated() {
      let rig=JoeRig(look:set.look)
      save(rig.portrait(cell:820,yaw:0.26), "look\(i)")
      for t in 0..<24 {autoreleasepool{
        save(rig.portrait(cell:416,yaw:0.26+Float(t)*(.pi/12)), "turn\(i)-\(t)")
      }}
    }
  }
}
