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

package model

kind: "Korrel8rGraphPanel"
spec: close({
	startQuery?:     string
	mode?:           "neighbors" | "goals"
	goals?:          string
	datasourceName?: string
	// Omit depth for the Korrel8r default; 0 returns only the start results.
	depth?: int & >=0
	limit?: int & >=1
})
