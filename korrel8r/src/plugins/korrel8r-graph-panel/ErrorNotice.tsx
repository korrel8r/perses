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

import { Alert, AlertTitle, SvgIcon } from '@mui/material';
import type { ReactElement, ReactNode } from 'react';

/** Material Design "error" glyph: a filled circle with an exclamation mark. */
export function ErrorIcon(props: { fontSize?: 'small' | 'medium' }): ReactElement {
  return (
    <SvgIcon fontSize={props.fontSize ?? 'medium'} aria-hidden data-testid="error-icon">
      <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z" />
    </SvgIcon>
  );
}

/** Icon-led error response notice with message and advice. */
export function ErrorNotice(props: { title: string; message: ReactNode; advice?: string }): ReactElement {
  const { title, message, advice } = props;
  return (
    <Alert
      severity="error"
      icon={<ErrorIcon />}
      sx={{
        alignItems: 'flex-start',
        textAlign: 'left',
        '& .MuiAlert-message': { width: '100%', minWidth: 0 },
        '& p': { m: 0 },
        '& p + p': { mt: 0.5 },
      }}
    >
      <AlertTitle sx={{ mb: 0.5, mt: 0 }}>{title}</AlertTitle>
      <p>{message}</p>
      {advice ? <p>{advice}</p> : null}
    </Alert>
  );
}
