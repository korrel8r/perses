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

import type { IconDefinition } from '@fortawesome/fontawesome-common-types';
import {
  faChartGantt,
  faChartLine,
  faCircle,
  faCircleDot,
  faClockRotateLeft,
  faClone,
  faCube,
  faFileLines,
  faFileShield,
  faFolder,
  faHexagonNodes,
  faListCheck,
  faNetworkWired,
  faServer,
  faShuffle,
  faSliders,
} from '@fortawesome/free-solid-svg-icons';
import { AttentionBellIconConfig } from '@patternfly/react-icons/dist/js/icons/attention-bell-icon';
import { ClusterIconConfig } from '@patternfly/react-icons/dist/js/icons/cluster-icon';
import { OutlinedHddIconConfig } from '@patternfly/react-icons/dist/js/icons/outlined-hdd-icon';
import { ServiceIconConfig } from '@patternfly/react-icons/dist/js/icons/service-icon';

import { unversionedK8sClass } from './k8sClass';
import { KubernetesIconConfig } from './KubernetesIcon';

// ECharts needs SVG image symbols rather than React elements. The source
// matches the console plugin's Font Awesome / PatternFly icon choices.
function fa(icon: IconDefinition): string {
  const [width, height, , , paths] = icon.icon;
  const data = Array.isArray(paths) ? paths : [paths];
  return `<svg width="25" height="25" viewBox="0 0 ${width} ${height}">${data.map((path) => `<path fill="currentColor" d="${path}"/>`).join('')}</svg>`;
}

function pf(icon: { icon: { width: number; height: number; svgPathData: string } }): string {
  const { width, height, svgPathData } = icon.icon;
  return `<svg width="25" height="25" viewBox="0 0 ${width} ${height}"><path fill="currentColor" d="${svgPathData}"/></svg>`;
}

function kubernetes(): string {
  const { width, height, svgPath } = KubernetesIconConfig;
  return `<svg width="25" height="25" viewBox="0 0 ${width} ${height}"><path fill="currentColor" d="${svgPath}"/></svg>`;
}

const domainIcons: Record<string, string> = {
  alert: pf(AttentionBellIconConfig),
  k8s: kubernetes(),
  log: fa(faFileLines),
  metric: fa(faChartLine),
  netflow: fa(faNetworkWired),
  trace: fa(faChartGantt),
};

// Keys are versionless k8s classes, Kind[.group]: the icon survives new API
// versions without touching this list. The exact class name is tried first.
const classIcons: Record<string, string> = {
  'k8s:ConfigMap': fa(faSliders),
  'k8s:CronJob': fa(faClockRotateLeft),
  'k8s:Deployment.apps': fa(faServer),
  'k8s:DaemonSet': fa(faServer),
  'k8s:StatefulSet': fa(faServer),
  'k8s:Endpoints': fa(faHexagonNodes),
  'k8s:EndpointSlice.discovery.k8s.io': fa(faHexagonNodes),
  'k8s:Event': fa(faListCheck),
  'k8s:Namespace': fa(faFolder),
  'k8s:Node': pf(OutlinedHddIconConfig),
  'k8s:Secret': fa(faFileShield),
  'k8s:ReplicaSet.apps': fa(faClone),
  'k8s:PersistentVolume': fa(faCircleDot),
  'k8s:PersistentVolumeClaim': fa(faCircle),
  'k8s:Pod': fa(faCube),
  'k8s:Route.route.openshift.io': fa(faShuffle),
  'k8s:Gateway.gateway.networking.k8s.io': fa(faShuffle),
  'k8s:Ingress.networking.k8s.io': fa(faShuffle),
  'k8s:Service': pf(ServiceIconConfig),
};

const fallbackIcon = pf(ClusterIconConfig);

/** k8s:Kind[.group] without the version, for version-insensitive lookup. */
function versionlessK8s(id: string): string | undefined {
  if (!id.startsWith('k8s:')) return undefined;
  const unversioned = unversionedK8sClass(id.slice('k8s:'.length));
  return unversioned ? `k8s:${unversioned}` : undefined;
}

/** Inner SVG markup for the exact class, its domain, or the generic cluster. */
export function nodeIcon(id: string): string {
  const versionless = versionlessK8s(id);
  return (
    classIcons[id] ??
    (versionless !== undefined ? classIcons[versionless] : undefined) ??
    domainIcons[id.split(':')[0]!] ??
    fallbackIcon
  );
}
