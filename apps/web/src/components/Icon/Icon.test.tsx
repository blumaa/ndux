import { render } from '@testing-library/react';
import { Icon, IconRegistry, ICON_NAMES } from './Icon';

describe('Icon', () => {
  it.each(ICON_NAMES)('draws %s', (name) => {
    const { container } = render(
      <IconRegistry>
        <Icon name={name} />
      </IconRegistry>,
    );
    expect(container.querySelector('svg')).not.toBeNull();
  });
});
