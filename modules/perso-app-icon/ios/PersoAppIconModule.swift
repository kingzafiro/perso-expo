import ExpoModulesCore
import UIKit

public class PersoAppIconModule: Module {
  public func definition() -> ModuleDefinition {
    Name("PersoAppIcon")

    AsyncFunction("isSupportedAsync") { () -> Bool in
      return UIApplication.shared.supportsAlternateIcons
    }
    .runOnQueue(.main)

    AsyncFunction("getIconNameAsync") { () -> String? in
      return UIApplication.shared.alternateIconName
    }
    .runOnQueue(.main)

    AsyncFunction("setIconNameAsync") { (iconName: String?, promise: Promise) in
      DispatchQueue.main.async {
        guard UIApplication.shared.supportsAlternateIcons else {
          promise.reject(
            "ERR_ALTERNATE_ICON_UNSUPPORTED",
            "Este dispositivo no permite cambiar el ícono de la aplicación."
          )
          return
        }

        let targetName: String? = {
          guard let raw = iconName?.trimmingCharacters(in: .whitespacesAndNewlines), !raw.isEmpty else {
            return nil
          }
          return raw
        }()

        if UIApplication.shared.alternateIconName == targetName {
          promise.resolve(targetName)
          return
        }

        UIApplication.shared.setAlternateIconName(targetName) { error in
          if let error = error {
            promise.reject("ERR_SET_ALTERNATE_ICON", error.localizedDescription)
          } else {
            promise.resolve(targetName)
          }
        }
      }
    }
  }
}
