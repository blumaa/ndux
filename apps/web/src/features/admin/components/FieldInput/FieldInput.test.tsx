import { render, screen } from '@testing-library/react';
import { FieldInput } from './FieldInput';

it('coordinate input takes negative decimals (no min, any step)', () => {
  render(
    <FieldInput field={{ name: 'map_lng', kind: 'coordinate', label: 'admin.field.mapLng' }} value="-93.28" onChange={() => {}} />,
  );
  const input = screen.getByRole('spinbutton');
  expect(input).toHaveAttribute('step', 'any');
  expect(input).not.toHaveAttribute('min');
});
