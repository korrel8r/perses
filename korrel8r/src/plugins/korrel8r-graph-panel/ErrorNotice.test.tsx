// Copyright The Perses Authors
// Licensed under the Apache License, Version 2.0 (the "License");
// you may not use this file except in compliance with the License.
// You may obtain a copy of the License at
//
// https://www.apache.org/licenses/LICENSE-2.0
//
// Unless required by applicable law or agreed to in writing, software
// distributed under the License is distributed on an "AS IS" BASIS,
// WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
// See the License for the specific language governing permissions and
// limitations under the License.

import { render, screen } from '@testing-library/react';

import { ErrorIcon, ErrorNotice } from './ErrorNotice';

test('ErrorIcon renders an accessible decorative glyph', () => {
  const { container } = render(<ErrorIcon />);
  expect(screen.getByTestId('error-icon')).toBeInTheDocument();
  expect(screen.getByTestId('error-icon')).toHaveAttribute('aria-hidden', 'true');
  expect(container.querySelector('path')).toHaveAttribute('d', expect.stringContaining('M12 2C6.48'));
});

test('ErrorNotice shows title, message, and advice', () => {
  render(
    <ErrorNotice
      title="Graph request failed (HTTP 400 Bad Request)"
      message="boom"
      advice="Check the graph query and datasource configuration."
    />,
  );
  const alert = screen.getByRole('alert');
  expect(alert).toHaveTextContent('Graph request failed (HTTP 400 Bad Request)');
  expect(alert.querySelector('p')?.textContent).toBe('boom');
  expect(alert.querySelectorAll('p')[1]?.textContent).toBe('Check the graph query and datasource configuration.');
  expect(alert.querySelector('details')).not.toBeInTheDocument();
});

test('ErrorNotice omits optional advice', () => {
  render(<ErrorNotice title="Failed" message="no datasource" />);
  const alert = screen.getByRole('alert');
  expect(alert.querySelectorAll('p')).toHaveLength(1);
  expect(alert.querySelector('details')).not.toBeInTheDocument();
  expect(screen.getByTestId('error-icon')).toBeInTheDocument();
});
