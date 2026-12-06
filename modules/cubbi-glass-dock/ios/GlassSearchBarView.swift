import ExpoModulesCore
import UIKit

public final class GlassSearchBarView: ExpoView, UITextFieldDelegate {
  let onChangeText = EventDispatcher()
  let onSubmit = EventDispatcher()
  let onPressAdd = EventDispatcher()
  let onPressVoice = EventDispatcher()

  private let surface = GlassSurfaceView()
  private let outline = UIView()
  private let addButton = UIButton(type: .system)
  private let voiceButton = UIButton(type: .system)
  private let sendButton = UIButton(type: .custom)
  private let textField = UITextField()

  private var maxLength = 0
  private var placeholderText = ""
  private var foregroundColor: UIColor = .label
  private var placeholderColor: UIColor = .secondaryLabel
  private var accentForegroundColor: UIColor = .white

  private let buttonSize: CGFloat = 44
  private let horizontalInset: CGFloat = 6
  private let fieldSpacing: CGFloat = 4
  private let sendInset: CGFloat = 2

  public required init(appContext: AppContext? = nil) {
    super.init(appContext: appContext)
    clipsToBounds = false

    surface.style = .clear
    addSubview(surface)

    outline.isUserInteractionEnabled = false
    outline.backgroundColor = .clear
    outline.layer.borderWidth = 1
    outline.layer.borderColor = UIColor.separator.cgColor
    outline.layer.cornerCurve = .continuous
    addSubview(outline)

    addButton.addTarget(self, action: #selector(pressAdd), for: .touchUpInside)
    voiceButton.addTarget(self, action: #selector(pressVoice), for: .touchUpInside)
    sendButton.addTarget(self, action: #selector(pressSend), for: .touchUpInside)
    sendButton.clipsToBounds = true
    sendButton.isHidden = true
    sendButton.backgroundColor = .systemTeal

    textField.delegate = self
    textField.borderStyle = .none
    textField.backgroundColor = .clear
    textField.returnKeyType = .send
    textField.enablesReturnKeyAutomatically = true
    textField.clearButtonMode = .never
    textField.addTarget(self, action: #selector(textDidChange), for: .editingChanged)

    addSubview(addButton)
    addSubview(textField)
    addSubview(voiceButton)
    addSubview(sendButton)

    applyStyle()
  }

  func applyValue(_ value: String) {
    let current = textField.text ?? ""
    guard value != current else {
      return
    }
    if textField.isEditing && !value.isEmpty {
      return
    }
    textField.text = value
    refreshState()
  }

  func setPlaceholder(_ placeholder: String) {
    placeholderText = placeholder
    textField.accessibilityLabel = placeholder
    applyStyle()
  }

  func setMaxLength(_ length: Int) {
    maxLength = max(length, 0)
  }

  func setColorScheme(_ colorScheme: String?) {
    overrideUserInterfaceStyle = CubbiGlass.userInterfaceStyle(for: colorScheme)
    surface.fallbackStyle = colorScheme == "dark" ? .systemThinMaterialDark : .systemThinMaterialLight
  }

  func setForegroundColor(_ color: UIColor?) {
    foregroundColor = color ?? .label
    applyStyle()
  }

  func setPlaceholderColor(_ color: UIColor?) {
    placeholderColor = color ?? .secondaryLabel
    applyStyle()
  }

  func setAccentColor(_ color: UIColor?) {
    let accent = color ?? .systemTeal
    textField.tintColor = accent
    sendButton.backgroundColor = accent
  }

  func setAccentForegroundColor(_ color: UIColor?) {
    accentForegroundColor = color ?? .white
    applyStyle()
  }

  func setOutlineColor(_ color: UIColor?) {
    outline.layer.borderColor = (color ?? .separator).cgColor
  }

  func setGlassTintColor(_ color: UIColor?) {
    surface.glassTintColor = color
  }

  func setAddLabel(_ label: String) {
    addButton.accessibilityLabel = label
  }

  func setVoiceLabel(_ label: String) {
    voiceButton.accessibilityLabel = label
  }

  func setSubmitLabel(_ label: String) {
    sendButton.accessibilityLabel = label
  }

  public override func layoutSubviews() {
    super.layoutSubviews()
    surface.frame = bounds
    outline.frame = bounds
    outline.layer.cornerRadius = bounds.height / 2

    let buttonY = (bounds.height - buttonSize) / 2
    addButton.frame = CGRect(x: horizontalInset, y: buttonY, width: buttonSize, height: buttonSize)
    let trailingX = bounds.width - horizontalInset - buttonSize
    voiceButton.frame = CGRect(x: trailingX, y: buttonY, width: buttonSize, height: buttonSize)
    let sendSize = buttonSize - sendInset * 2
    sendButton.frame = CGRect(x: trailingX + sendInset, y: buttonY + sendInset, width: sendSize, height: sendSize)
    sendButton.layer.cornerRadius = sendSize / 2

    let fieldX = addButton.frame.maxX + fieldSpacing
    let fieldWidth = max(trailingX - fieldSpacing - fieldX, 0)
    textField.frame = CGRect(x: fieldX, y: 0, width: fieldWidth, height: bounds.height)
  }

  public func textField(
    _ textField: UITextField,
    shouldChangeCharactersIn range: NSRange,
    replacementString string: String
  ) -> Bool {
    guard maxLength > 0 else {
      return true
    }
    let current = (textField.text ?? "") as NSString
    let next = current.replacingCharacters(in: range, with: string) as NSString
    return next.length <= maxLength
  }

  public func textFieldShouldReturn(_ textField: UITextField) -> Bool {
    submit()
    return false
  }

  public func textFieldDidBeginEditing(_ textField: UITextField) {
    refreshState()
  }

  public func textFieldDidEndEditing(_ textField: UITextField) {
    refreshState()
  }

  @objc private func textDidChange() {
    refreshState()
    onChangeText(["text": textField.text ?? ""])
  }

  @objc private func pressAdd() {
    onPressAdd()
  }

  @objc private func pressVoice() {
    onPressVoice()
  }

  @objc private func pressSend() {
    submit()
  }

  private func submit() {
    let text = textField.text ?? ""
    guard !trimmed(text).isEmpty else {
      return
    }
    onSubmit(["text": text])
  }

  private func refreshState() {
    let text = textField.text ?? ""
    let hasText = !trimmed(text).isEmpty
    sendButton.isHidden = !hasText
    voiceButton.isHidden = hasText
    textField.textAlignment = !textField.isEditing && text.isEmpty ? .center : .natural
  }

  private func applyStyle() {
    let font = bodyFont()
    textField.font = font
    textField.textColor = foregroundColor
    textField.attributedPlaceholder = NSAttributedString(
      string: placeholderText,
      attributes: [.foregroundColor: placeholderColor, .font: font]
    )
    addButton.tintColor = foregroundColor
    voiceButton.tintColor = foregroundColor
    addButton.setImage(symbol("plus", pointSize: 20, weight: .regular), for: .normal)
    voiceButton.setImage(symbol("mic", pointSize: 19, weight: .regular), for: .normal)
    let arrowSymbol = symbol("arrow.up", pointSize: 17, weight: .semibold)
    let arrow = arrowSymbol?.withTintColor(accentForegroundColor, renderingMode: .alwaysOriginal)
    sendButton.setImage(arrow, for: .normal)
    refreshState()
  }

  private func symbol(_ name: String, pointSize: CGFloat, weight: UIImage.SymbolWeight) -> UIImage? {
    let configuration = UIImage.SymbolConfiguration(pointSize: pointSize, weight: weight)
    return UIImage(systemName: name, withConfiguration: configuration)
  }

  private func bodyFont() -> UIFont {
    return UIFont(name: "PlusJakartaSans-Regular", size: 16) ?? .systemFont(ofSize: 16)
  }

  private func trimmed(_ text: String) -> String {
    return text.trimmingCharacters(in: .whitespacesAndNewlines)
  }
}
