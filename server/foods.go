package main

import (
	_ "embed"
	"net/http"
	"strings"
)

// foodsJSON es una base chica de platos caseros argentinos. Los valores son
// aproximados por porción típica y conviene que los revise una nutricionista.
//
//go:embed foods.json
var foodsJSON []byte

type food struct {
	ID       string   `json:"id"`
	Name     string   `json:"name"`
	Aliases  []string `json:"aliases"`
	Portion  string   `json:"portion"`
	Grams    float64  `json:"grams"`
	Calories float64  `json:"calories"`
	Protein  float64  `json:"protein"`
	Carbs    float64  `json:"carbs"`
	Fat      float64  `json:"fat"`
}

func (s *server) searchFoods(w http.ResponseWriter, r *http.Request) {
	q := normalize(r.URL.Query().Get("q"))
	out := []food{}
	for _, f := range s.foods {
		hay := normalize(f.Name + " " + strings.Join(f.Aliases, " "))
		if q == "" || strings.Contains(hay, q) {
			out = append(out, f)
		}
		if len(out) == 25 {
			break
		}
	}
	write(w, 200, map[string]any{"foods": out, "approximate": true})
}
