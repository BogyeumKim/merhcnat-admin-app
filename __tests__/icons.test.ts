import { icons } from '@/shared/ui/icons';
import { icons as iosIcons } from '@/shared/ui/icons.ios';

it('has the same icon names on both platforms', () => {
  expect(Object.keys(iosIcons).sort()).toEqual(Object.keys(icons).sort());
});
