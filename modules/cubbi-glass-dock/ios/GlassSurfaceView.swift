import UIKit

final class GlassSurfaceView: UIView {
  enum Style {
    case regular
    case clear
  }

  private let effectView = UIVisualEffectView()
  private var isInstalled = false
  private var visibilityLink: CADisplayLink?

  var style: Style = .regular {
    didSet {
      if oldValue != style {
        reinstall()
      }
    }
  }

  var glassTintColor: UIColor? {
    didSet {
      if oldValue != glassTintColor {
        reinstall()
      }
    }
  }

  var fallbackStyle: UIBlurEffect.Style = .systemThinMaterial {
    didSet {
      applyFallback()
    }
  }

  override init(frame: CGRect) {
    super.init(frame: frame)
    isUserInteractionEnabled = false
    effectView.frame = bounds
    effectView.autoresizingMask = [.flexibleWidth, .flexibleHeight]
    addSubview(effectView)
    applyFallback()
  }

  required init?(coder: NSCoder) {
    return nil
  }

  deinit {
    visibilityLink?.invalidate()
  }

  override func layoutSubviews() {
    super.layoutSubviews()
    applyCorners()
    guard CubbiGlass.isAvailable, !isInstalled else {
      return
    }
    if isRenderable {
      install()
    } else {
      waitForVisibility()
    }
  }

  override func willMove(toWindow newWindow: UIWindow?) {
    super.willMove(toWindow: newWindow)
    if newWindow == nil, CubbiGlass.isAvailable {
      effectView.effect = UIVisualEffect()
    }
  }

  override func didMoveToWindow() {
    super.didMoveToWindow()
    if window == nil {
      isInstalled = false
      stopWaitingForVisibility()
    } else {
      setNeedsLayout()
    }
  }

  fileprivate func visibilityTick() {
    if isRenderable {
      setNeedsLayout()
    }
  }

  private var isRenderable: Bool {
    guard window != nil else {
      return false
    }
    var opacity: CGFloat = 1
    var view: UIView? = self
    while let current = view {
      if current.isHidden {
        return false
      }
      opacity *= current.alpha
      view = current.superview
    }
    return opacity > 0.02
  }

  private func applyFallback() {
    guard !CubbiGlass.isAvailable else {
      return
    }
    effectView.effect = UIBlurEffect(style: fallbackStyle)
  }

  private func reinstall() {
    guard CubbiGlass.isAvailable, isInstalled else {
      return
    }
    isInstalled = false
    setNeedsLayout()
  }

  private func install() {
    isInstalled = true
    stopWaitingForVisibility()
    effectView.effect = UIVisualEffect()
    #if compiler(>=6.2)
    if #available(iOS 26.0, *) {
      let glassStyle: UIGlassEffect.Style = style == .clear ? .clear : .regular
      let effect = UIGlassEffect(style: glassStyle)
      effect.tintColor = glassTintColor
      effect.isInteractive = false
      effectView.effect = effect
    }
    #endif
    applyCorners()
  }

  private func applyCorners() {
    let radius = bounds.height / 2
    #if compiler(>=6.2)
    if #available(iOS 26.0, *), CubbiGlass.isAvailable {
      let corner = UICornerRadius(floatLiteral: radius)
      effectView.cornerConfiguration = .corners(
        topLeftRadius: corner,
        topRightRadius: corner,
        bottomLeftRadius: corner,
        bottomRightRadius: corner
      )
      return
    }
    #endif
    effectView.layer.cornerRadius = radius
    effectView.layer.cornerCurve = .continuous
    effectView.clipsToBounds = true
  }

  private func waitForVisibility() {
    guard visibilityLink == nil else {
      return
    }
    let link = CADisplayLink(target: GlassVisibilityProxy(self), selector: #selector(GlassVisibilityProxy.tick))
    link.add(to: .main, forMode: .common)
    visibilityLink = link
  }

  private func stopWaitingForVisibility() {
    visibilityLink?.invalidate()
    visibilityLink = nil
  }
}

private final class GlassVisibilityProxy: NSObject {
  private weak var surface: GlassSurfaceView?

  init(_ surface: GlassSurfaceView) {
    self.surface = surface
  }

  @objc func tick() {
    surface?.visibilityTick()
  }
}
