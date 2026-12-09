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

import { nodeIcon } from './nodeIcon';

test('matches class icons across API versions, including future ones', () => {
  expect(nodeIcon('k8s:Pod.v1')).toContain('viewBox="0 0 512 512"');
  expect(nodeIcon('k8s:Pod.v1')).not.toBe(nodeIcon('k8s:Unknown.v1'));
  // A new API version keeps the class icon instead of falling back.
  expect(nodeIcon('k8s:Pod.v2')).toBe(nodeIcon('k8s:Pod.v1'));
  expect(nodeIcon('k8s:Deployment.v2.apps')).toBe(nodeIcon('k8s:Deployment.v1.apps'));
  // Versionless ids match directly.
  expect(nodeIcon('k8s:Pod')).toBe(nodeIcon('k8s:Pod.v1'));
  expect(nodeIcon('k8s:Service.v1')).not.toBe(nodeIcon('k8s:Unknown.v1'));
});

test('uses domain icons and a generic fallback', () => {
  expect(nodeIcon('log:application')).not.toBe(nodeIcon('metric:cpu'));
  expect(nodeIcon('other:thing')).toBe(nodeIcon('unknown:thing'));
  expect(nodeIcon('k8s:Unknown.v1')).not.toBe(nodeIcon('unknown:thing'));
});
