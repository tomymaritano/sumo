package main

import "testing"

func TestListenAddr(t *testing.T) {
	cases := []struct {
		name string
		vars map[string]string
		want string
	}{
		{"default is loopback", nil, "127.0.0.1:8080"},
		{"platform PORT listens on all interfaces", map[string]string{"PORT": "3000"}, "0.0.0.0:3000"},
		{"APP_ADDR wins over PORT", map[string]string{"APP_ADDR": "127.0.0.1:9000", "PORT": "3000"}, "127.0.0.1:9000"},
	}
	for _, c := range cases {
		t.Run(c.name, func(t *testing.T) {
			got := listenAddr(func(k string) string { return c.vars[k] })
			if got != c.want {
				t.Fatalf("listenAddr = %q, want %q", got, c.want)
			}
		})
	}
}
