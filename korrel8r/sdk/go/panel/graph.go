// Copyright The Perses Authors
// Licensed under the Apache License, Version 2.0 (the "License");
// you may not use this file except in compliance with the License.
// You may obtain a copy of the License at
//
// http://www.apache.org/licenses/LICENSE-2.0
//
// Unless required by applicable law or agreed to in writing, software
// distributed under the License is distributed on an "AS IS" BASIS,
// WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
// See the License for the specific language governing permissions and
// limitations under the License.

package panel

import (
	"github.com/perses/perses/go-sdk/panel"
)

const PluginKind = "Korrel8rGraphPanel"

// Mode selects how the correlation graph is requested.
type Mode string

const (
	// NeighborsMode follows rules outward from the start query up to a depth.
	NeighborsMode Mode = "neighbors"
	// GoalsMode searches for paths from the start query to goal classes.
	GoalsMode Mode = "goals"
)

// PluginSpec is the Korrel8rGraphPanel plugin spec.
type PluginSpec struct {
	StartQuery     string `json:"startQuery,omitempty" yaml:"startQuery,omitempty"`
	Mode           Mode   `json:"mode,omitempty" yaml:"mode,omitempty"`
	Goals          string `json:"goals,omitempty" yaml:"goals,omitempty"`
	DatasourceName string `json:"datasourceName,omitempty" yaml:"datasourceName,omitempty"`
	Depth          *int   `json:"depth,omitempty" yaml:"depth,omitempty"`
	Limit          *int   `json:"limit,omitempty" yaml:"limit,omitempty"`
}

type Option func(plugin *Builder) error

type Builder struct {
	PluginSpec `json:",inline" yaml:",inline"`
}

func create(options ...Option) (Builder, error) {
	builder := &Builder{
		PluginSpec: PluginSpec{},
	}

	for _, opt := range options {
		if err := opt(builder); err != nil {
			return *builder, err
		}
	}

	return *builder, nil
}

// Graph creates a Korrel8r graph panel.
func Graph(options ...Option) panel.Option {
	return func(builder *panel.Builder) error {
		r, err := create(options...)
		if err != nil {
			return err
		}
		builder.Spec.Plugin.Kind = PluginKind
		builder.Spec.Plugin.Spec = r.PluginSpec
		return nil
	}
}
