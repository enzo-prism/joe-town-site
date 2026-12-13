// Build with Joe Town 29.1 JoeRig.swift, JoeStudio.swift and GameCore.
import AppKit
import GameCore
@main enum Portraits {
 static func main() throws {
    let rigs = [
        JoeRig(look: .init(plumage: .plumageWhite, hat: .hatStraw, neck: .neckScarf, eyes: .eyesRound)),
        JoeRig(look: .init(plumage: .plumageSky, hat: .hatWizard, neck: .neckKnit, eyes: .eyesStars)),
        JoeRig(look: .init(plumage: .plumageCinnamon, hat: .hatCowboy, neck: .neckBandana)),
        JoeRig(look: .init(plumage: .plumageRose, hat: .hatFlowers, neck: .neckLei, eyes: .eyesHearts)),
        JoeRig(look: .init(plumage: .plumageGolden)),
        JoeRig(look: .init(plumage: .plumageWhite, hat: .hatChef, neck: .neckBowtie))
    ]
    func save(_ name:String,_ cg:CGImage?) {
      let dest = URL(fileURLWithPath:CommandLine.arguments[1]).appendingPathComponent(name+".png")
      try! NSBitmapImageRep(cgImage:cg!).representation(using:.png, properties:[:])!.write(to: dest)
    }
    for (index,rig) in rigs.enumerated(){
      save("joe\(index)",rig.portrait(cell:768,yaw: -0.38,time:0.31,greeting:.wave))
      save("front\(index)",rig.portrait(cell:640,yaw:0.32))
      for i in 0..<24 {autoreleasepool{
        save("treat\(index)-\(i)",rig.portrait(cell:352,yaw:0.32,time:Float(i)*0.057,greeting:.treat))
        save("turn\(index)-\(i)",rig.portrait(cell:416,yaw:0.32+Float(i)*(.pi/12)))
      }}
    }
    for i in 0..<24 {autoreleasepool{
      save("wave\(i)",rigs[0].portrait(cell:560,yaw:-0.38,time:Float(i)*0.049,greeting:.wave))
    }}
 }
}
