import ExpoModulesCore
import UIKit

struct GlassTabItem: Record {
  @Field
  var symbol: String = ""

  @Field
  var selectedSymbol: String = ""

  @Field
  var label: String = ""
}

public final class GlassTabBarView: ExpoView {
  let onSelectTab = EventDispatcher()

  private let indicator = UIView()
  private let lens = GlassSurfaceView()
  private let feedback = UISelectionFeedbackGenerator()
  private var slots: [GlassTabSlotView] = []
  private var items: [GlassTabItem] = []

  private var selectedIndex = 0
  private var highlightedIndex = 0
  private var isDragging = false
  private var hasPlacedIndicator = false

  private var itemWidth: CGFloat = 66
  private var itemSpacing: CGFloat = 20
  private var activeColor: UIColor = .label
  private var inactiveColor: UIColor = .secondaryLabel

  private let symbolConfiguration = UIImage.SymbolConfiguration(pointSize: 19, weight: .medium)
  private let liftScale: CGFloat = 1.18

  public required init(appContext: AppContext? = nil) {
    super.init(appContext: appContext)
    clipsToBounds = false
    accessibilityTraits = .tabBar

    indicator.isUserInteractionEnabled = false
    indicator.layer.cornerCurve = .continuous
    indicator.backgroundColor = .systemGray5
    indicator.isHidden = CubbiGlass.isAvailable
    addSubview(indicator)

    lens.style = .clear
    lens.isHidden = !CubbiGlass.isAvailable
    addSubview(lens)

    let press = UILongPressGestureRecognizer(target: self, action: #selector(handlePress(_:)))
    press.minimumPressDuration = 0
    press.allowableMovement = .greatestFiniteMagnitude
    addGestureRecognizer(press)
  }

  func setItems(_ newItems: [GlassTabItem]) {
    items = newItems
    slots.forEach { $0.removeFromSuperview() }
    slots = newItems.indices.map { (index: Int) -> GlassTabSlotView in
      let slot = GlassTabSlotView()
      slot.onActivate = { [weak self] in
        self?.select(index, fromAccessibility: true)
      }
      insertSubview(slot, belowSubview: lens)
      return slot
    }
    selectedIndex = clampedIndex(selectedIndex)
    highlightedIndex = selectedIndex
    refreshSlots()
    setNeedsLayout()
  }

  func setSelectedIndex(_ index: Int) {
    let next = clampedIndex(index)
    guard next != selectedIndex || next != highlightedIndex else {
      return
    }
    selectedIndex = next
    guard !isDragging else {
      return
    }
    highlightedIndex = next
    refreshSlots()
    moveIndicator(to: next, animated: hasPlacedIndicator)
  }

  func setItemWidth(_ width: CGFloat) {
    itemWidth = max(width, 1)
    setNeedsLayout()
  }

  func setItemSpacing(_ spacing: CGFloat) {
    itemSpacing = max(spacing, 0)
    setNeedsLayout()
  }

  func setColorScheme(_ colorScheme: String?) {
    overrideUserInterfaceStyle = CubbiGlass.userInterfaceStyle(for: colorScheme)
  }

  func setActiveColor(_ color: UIColor?) {
    activeColor = color ?? .label
    refreshSlots()
  }

  func setInactiveColor(_ color: UIColor?) {
    inactiveColor = color ?? .secondaryLabel
    refreshSlots()
  }

  func setIndicatorColor(_ color: UIColor?) {
    indicator.backgroundColor = color ?? .systemGray5
  }

  func setLensTintColor(_ color: UIColor?) {
    lens.glassTintColor = color
  }

  public override func layoutSubviews() {
    super.layoutSubviews()
    guard !slots.isEmpty else {
      return
    }
    for (index, slot) in slots.enumerated() {
      slot.bounds = CGRect(x: 0, y: 0, width: itemWidth, height: bounds.height)
      slot.center = CGPoint(x: slotCenter(index), y: bounds.midY)
    }
    let size = CGSize(width: itemWidth, height: max(bounds.height - 4, 0))
    indicator.bounds = CGRect(origin: .zero, size: size)
    indicator.layer.cornerRadius = size.height / 2
    lens.bounds = CGRect(origin: .zero, size: size)
    guard !isDragging else {
      return
    }
    placeIndicator(at: CGPoint(x: slotCenter(highlightedIndex), y: bounds.midY))
    hasPlacedIndicator = bounds.width > 0
  }

  @objc private func handlePress(_ gesture: UILongPressGestureRecognizer) {
    guard !slots.isEmpty else {
      return
    }
    let x = gesture.location(in: self).x
    switch gesture.state {
    case .began:
      isDragging = true
      feedback.prepare()
      setLifted(true)
      track(x)
    case .changed:
      track(x)
    case .ended:
      isDragging = false
      setLifted(false)
      select(slotIndex(at: x), fromAccessibility: false)
    case .cancelled, .failed:
      isDragging = false
      setLifted(false)
      highlightedIndex = selectedIndex
      refreshSlots()
      moveIndicator(to: selectedIndex, animated: true)
    default:
      break
    }
  }

  private func track(_ x: CGFloat) {
    let lower = slotCenter(0)
    let upper = slotCenter(slots.count - 1)
    let centerX = min(max(x, lower), upper)
    UIView.animate(
      withDuration: 0.16,
      delay: 0,
      options: [.beginFromCurrentState, .allowUserInteraction, .curveEaseOut]
    ) {
      self.lens.center.x = centerX
      self.indicator.center.x = centerX
    }
    let index = slotIndex(at: x)
    guard index != highlightedIndex else {
      return
    }
    highlightedIndex = index
    feedback.selectionChanged()
    feedback.prepare()
    refreshSlots()
  }

  private func select(_ index: Int, fromAccessibility: Bool) {
    let next = clampedIndex(index)
    if fromAccessibility, next != selectedIndex {
      feedback.selectionChanged()
    }
    highlightedIndex = next
    selectedIndex = next
    refreshSlots()
    moveIndicator(to: next, animated: true)
    onSelectTab(["index": next])
  }

  private func setLifted(_ lifted: Bool) {
    guard CubbiGlass.isAvailable, !UIAccessibility.isReduceMotionEnabled else {
      return
    }
    let transform = lifted ? CGAffineTransform(scaleX: liftScale, y: liftScale) : .identity
    UIView.animate(
      withDuration: 0.32,
      delay: 0,
      usingSpringWithDamping: 0.72,
      initialSpringVelocity: 0,
      options: [.beginFromCurrentState, .allowUserInteraction]
    ) {
      self.lens.transform = transform
    }
  }

  private func moveIndicator(to index: Int, animated: Bool) {
    guard !slots.isEmpty, bounds.width > 0 else {
      return
    }
    let center = CGPoint(x: slotCenter(index), y: bounds.midY)
    guard animated, !UIAccessibility.isReduceMotionEnabled else {
      placeIndicator(at: center)
      return
    }
    UIView.animate(
      withDuration: 0.42,
      delay: 0,
      usingSpringWithDamping: 0.8,
      initialSpringVelocity: 0,
      options: [.beginFromCurrentState, .allowUserInteraction]
    ) {
      self.placeIndicator(at: center)
    }
  }

  private func placeIndicator(at center: CGPoint) {
    lens.center = center
    indicator.center = center
  }

  private func refreshSlots() {
    for (index, slot) in slots.enumerated() {
      let item = items[index]
      let isSelected = index == highlightedIndex
      let symbol = isSelected && !item.selectedSymbol.isEmpty ? item.selectedSymbol : item.symbol
      slot.update(
        image: UIImage(systemName: symbol, withConfiguration: symbolConfiguration),
        color: isSelected ? activeColor : inactiveColor,
        label: item.label,
        isSelected: isSelected
      )
    }
  }

  private func slotCenter(_ index: Int) -> CGFloat {
    let count = CGFloat(slots.count)
    let total = count * itemWidth + max(count - 1, 0) * itemSpacing
    let origin = (bounds.width - total) / 2
    return origin + CGFloat(index) * (itemWidth + itemSpacing) + itemWidth / 2
  }

  private func slotIndex(at x: CGFloat) -> Int {
    var closest = 0
    var closestDistance = CGFloat.greatestFiniteMagnitude
    for index in slots.indices {
      let distance = abs(slotCenter(index) - x)
      if distance < closestDistance {
        closestDistance = distance
        closest = index
      }
    }
    return closest
  }

  private func clampedIndex(_ index: Int) -> Int {
    guard !items.isEmpty else {
      return max(index, 0)
    }
    return min(max(index, 0), items.count - 1)
  }
}

final class GlassTabSlotView: UIView {
  private let imageView = UIImageView()
  var onActivate: (() -> Void)?

  override init(frame: CGRect) {
    super.init(frame: frame)
    isUserInteractionEnabled = false
    isAccessibilityElement = true
    imageView.contentMode = .center
    addSubview(imageView)
  }

  required init?(coder: NSCoder) {
    return nil
  }

  override func layoutSubviews() {
    super.layoutSubviews()
    imageView.frame = bounds
  }

  override func accessibilityActivate() -> Bool {
    onActivate?()
    return true
  }

  func update(image: UIImage?, color: UIColor, label: String, isSelected: Bool) {
    imageView.image = image?.withRenderingMode(.alwaysTemplate)
    imageView.tintColor = color
    accessibilityLabel = label
    var traits: UIAccessibilityTraits = .button
    if isSelected {
      traits.insert(.selected)
    }
    accessibilityTraits = traits
  }
}
