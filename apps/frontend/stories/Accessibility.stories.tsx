import { AccessibilityMenu } from '@/shared/accessibility/AccessibilityMenu';
import { ThemeSwitcher } from '@/shared/theme/ThemeSwitcher';
export default { title: 'Accessibility/Preferences' };
export const Preferencias = {
  render: () => (
    <div className="samples">
      <ThemeSwitcher />
      <AccessibilityMenu />
    </div>
  ),
};
