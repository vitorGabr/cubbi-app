import SwiftUI

struct CubbiGoogleMark: View {
    var body: some View {
        Canvas { context, size in
            let transform = CGAffineTransform(scaleX: size.width / 24, y: size.height / 24)
            context.fill(Self.segment0.applying(transform), with: .color(Color(red: 66.0 / 255.0, green: 133.0 / 255.0, blue: 244.0 / 255.0)))
            context.fill(Self.segment1.applying(transform), with: .color(Color(red: 52.0 / 255.0, green: 168.0 / 255.0, blue: 83.0 / 255.0)))
            context.fill(Self.segment2.applying(transform), with: .color(Color(red: 251.0 / 255.0, green: 188.0 / 255.0, blue: 5.0 / 255.0)))
            context.fill(Self.segment3.applying(transform), with: .color(Color(red: 234.0 / 255.0, green: 67.0 / 255.0, blue: 53.0 / 255.0)))
        }
        .frame(width: 22, height: 22)
        .accessibilityHidden(true)
    }

    private static var segment0: Path {
        Path { path in
            path.move(to: CGPoint(x: 23.5000, y: 12.3000))
            path.addCurve(to: CGPoint(x: 23.2000, y: 10.1000), control1: CGPoint(x: 23.5000, y: 11.4000), control2: CGPoint(x: 23.4000, y: 10.8000))
            path.addLine(to: CGPoint(x: 12.0000, y: 10.1000))
            path.addLine(to: CGPoint(x: 12.0000, y: 14.2000))
            path.addLine(to: CGPoint(x: 18.5000, y: 14.2000))
            path.addCurve(to: CGPoint(x: 16.1000, y: 18.0000), control1: CGPoint(x: 18.4000, y: 15.3000), control2: CGPoint(x: 17.7000, y: 16.9000))
            path.addLine(to: CGPoint(x: 19.8000, y: 20.9000))
            path.addCurve(to: CGPoint(x: 23.5000, y: 12.3000), control1: CGPoint(x: 22.1000, y: 18.8000), control2: CGPoint(x: 23.5000, y: 15.8000))
            path.closeSubpath()
        }
    }

    private static var segment1: Path {
        Path { path in
            path.move(to: CGPoint(x: 12.0000, y: 24.0000))
            path.addCurve(to: CGPoint(x: 19.9000, y: 21.1000), control1: CGPoint(x: 15.2000, y: 24.0000), control2: CGPoint(x: 18.0000, y: 22.9000))
            path.addLine(to: CGPoint(x: 16.2000, y: 18.2000))
            path.addCurve(to: CGPoint(x: 12.0000, y: 19.4000), control1: CGPoint(x: 15.2000, y: 18.9000), control2: CGPoint(x: 13.8000, y: 19.4000))
            path.addCurve(to: CGPoint(x: 5.1000, y: 14.4000), control1: CGPoint(x: 8.8000, y: 19.4000), control2: CGPoint(x: 6.1000, y: 17.3000))
            path.addLine(to: CGPoint(x: 1.2000, y: 17.4000))
            path.addCurve(to: CGPoint(x: 12.0000, y: 24.0000), control1: CGPoint(x: 3.2000, y: 21.3000), control2: CGPoint(x: 7.3000, y: 24.0000))
            path.closeSubpath()
        }
    }

    private static var segment2: Path {
        Path { path in
            path.move(to: CGPoint(x: 5.1000, y: 14.4000))
            path.addCurve(to: CGPoint(x: 4.7000, y: 12.0000), control1: CGPoint(x: 4.8000, y: 13.7000), control2: CGPoint(x: 4.7000, y: 12.9000))
            path.addCurve(to: CGPoint(x: 5.1000, y: 9.6000), control1: CGPoint(x: 4.7000, y: 11.1000), control2: CGPoint(x: 4.9000, y: 10.3000))
            path.addLine(to: CGPoint(x: 1.2000, y: 6.6000))
            path.addCurve(to: CGPoint(x: 0.0000, y: 12.0000), control1: CGPoint(x: 0.4000, y: 8.2000), control2: CGPoint(x: 0.0000, y: 10.0000))
            path.addCurve(to: CGPoint(x: 1.2000, y: 17.4000), control1: CGPoint(x: 0.0000, y: 14.0000), control2: CGPoint(x: 0.4000, y: 15.8000))
            path.addLine(to: CGPoint(x: 5.1000, y: 14.4000))
            path.closeSubpath()
        }
    }

    private static var segment3: Path {
        Path { path in
            path.move(to: CGPoint(x: 12.0000, y: 4.6000))
            path.addCurve(to: CGPoint(x: 16.7000, y: 6.4000), control1: CGPoint(x: 14.3000, y: 4.6000), control2: CGPoint(x: 15.8000, y: 5.6000))
            path.addLine(to: CGPoint(x: 20.0000, y: 3.1000))
            path.addCurve(to: CGPoint(x: 12.0000, y: 0.0000), control1: CGPoint(x: 18.0000, y: 1.2000), control2: CGPoint(x: 15.2000, y: 0.0000))
            path.addCurve(to: CGPoint(x: 1.2000, y: 6.6000), control1: CGPoint(x: 7.3000, y: 0.0000), control2: CGPoint(x: 3.2000, y: 2.7000))
            path.addLine(to: CGPoint(x: 5.1000, y: 9.6000))
            path.addCurve(to: CGPoint(x: 12.0000, y: 4.6000), control1: CGPoint(x: 6.1000, y: 6.7000), control2: CGPoint(x: 8.8000, y: 4.6000))
            path.closeSubpath()
        }
    }
}
