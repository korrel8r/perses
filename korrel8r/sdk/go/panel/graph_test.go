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
	"encoding/json"
	"testing"

	"github.com/perses/perses/go-sdk/panel"
)

func spec(t *testing.T, options ...Option) string {
	t.Helper()
	builder, err := panel.New("Graph", Graph(options...))
	if err != nil {
		t.Fatalf("panel creation failed: %v", err)
	}
	if builder.Spec.Plugin.Kind != PluginKind {
		t.Errorf("unexpected plugin kind: %s", builder.Spec.Plugin.Kind)
	}
	bytes, err := json.Marshal(builder.Spec.Plugin.Spec)
	if err != nil {
		t.Fatalf("marshal failed: %v", err)
	}
	return string(bytes)
}

func TestGraphWithoutOptions(t *testing.T) {
	if got := spec(t); got != `{}` {
		t.Errorf("unexpected spec: %s", got)
	}
}

func TestGraphNeighbors(t *testing.T) {
	got := spec(t, WithStartQuery(`k8s:Pod:{"namespace":"default"}`), WithNeighbors(0), WithLimit(50), WithDatasource("local"))
	want := `{"startQuery":"k8s:Pod:{\"namespace\":\"default\"}","mode":"neighbors","datasourceName":"local","depth":0,"limit":50}`
	if got != want {
		t.Errorf("unexpected spec:\ngot  %s\nwant %s", got, want)
	}
}

func TestGraphGoals(t *testing.T) {
	got := spec(t, WithStartQuery("mock:foo:x"), WithGoals("mock:bar", "mock:baz"))
	want := `{"startQuery":"mock:foo:x","mode":"goals","goals":"mock:bar, mock:baz"}`
	if got != want {
		t.Errorf("unexpected spec:\ngot  %s\nwant %s", got, want)
	}
}

func TestGraphInvalidOptions(t *testing.T) {
	invalid := map[string]Option{
		"empty start query": WithStartQuery(""),
		"negative depth":    WithNeighbors(-1),
		"no goals":          WithGoals(),
		"blank goal":        WithGoals("mock:bar", " "),
		"zero limit":        WithLimit(0),
	}
	for name, option := range invalid {
		if _, err := panel.New("Graph", Graph(option)); err == nil {
			t.Errorf("%s: expected an error", name)
		}
	}
}
