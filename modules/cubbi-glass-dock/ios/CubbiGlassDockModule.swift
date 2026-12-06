import ExpoModulesCore

public final class CubbiGlassDockModule: Module {
  public func definition() -> ModuleDefinition {
    Name("CubbiGlassDock")

    Constant("isLiquidGlassAvailable") {
      return CubbiGlass.isAvailable
    }

    View(GlassTabBarView.self) {
      Events("onSelectTab")

      Prop("items") { (view: GlassTabBarView, items: [GlassTabItem]) in
        view.setItems(items)
      }

      Prop("selectedIndex") { (view: GlassTabBarView, index: Int) in
        view.setSelectedIndex(index)
      }

      Prop("itemWidth") { (view: GlassTabBarView, width: CGFloat) in
        view.setItemWidth(width)
      }

      Prop("itemSpacing") { (view: GlassTabBarView, spacing: CGFloat) in
        view.setItemSpacing(spacing)
      }

      Prop("colorScheme") { (view: GlassTabBarView, colorScheme: String?) in
        view.setColorScheme(colorScheme)
      }

      Prop("activeColor") { (view: GlassTabBarView, color: UIColor?) in
        view.setActiveColor(color)
      }

      Prop("inactiveColor") { (view: GlassTabBarView, color: UIColor?) in
        view.setInactiveColor(color)
      }

      Prop("indicatorColor") { (view: GlassTabBarView, color: UIColor?) in
        view.setIndicatorColor(color)
      }

      Prop("lensTintColor") { (view: GlassTabBarView, color: UIColor?) in
        view.setLensTintColor(color)
      }
    }

    View(GlassSearchBarView.self) {
      Events("onChangeText", "onSubmit", "onPressAdd", "onPressVoice")

      Prop("value") { (view: GlassSearchBarView, value: String) in
        view.applyValue(value)
      }

      Prop("placeholder") { (view: GlassSearchBarView, placeholder: String) in
        view.setPlaceholder(placeholder)
      }

      Prop("maxLength") { (view: GlassSearchBarView, length: Int) in
        view.setMaxLength(length)
      }

      Prop("colorScheme") { (view: GlassSearchBarView, colorScheme: String?) in
        view.setColorScheme(colorScheme)
      }

      Prop("foregroundColor") { (view: GlassSearchBarView, color: UIColor?) in
        view.setForegroundColor(color)
      }

      Prop("placeholderColor") { (view: GlassSearchBarView, color: UIColor?) in
        view.setPlaceholderColor(color)
      }

      Prop("accentColor") { (view: GlassSearchBarView, color: UIColor?) in
        view.setAccentColor(color)
      }

      Prop("accentForegroundColor") { (view: GlassSearchBarView, color: UIColor?) in
        view.setAccentForegroundColor(color)
      }

      Prop("outlineColor") { (view: GlassSearchBarView, color: UIColor?) in
        view.setOutlineColor(color)
      }

      Prop("glassTintColor") { (view: GlassSearchBarView, color: UIColor?) in
        view.setGlassTintColor(color)
      }

      Prop("addLabel") { (view: GlassSearchBarView, label: String) in
        view.setAddLabel(label)
      }

      Prop("voiceLabel") { (view: GlassSearchBarView, label: String) in
        view.setVoiceLabel(label)
      }

      Prop("submitLabel") { (view: GlassSearchBarView, label: String) in
        view.setSubmitLabel(label)
      }
    }
  }
}
