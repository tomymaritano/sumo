package main

import (
	"context"
	"crypto"
	"crypto/ecdsa"
	"crypto/elliptic"
	"crypto/rsa"
	"crypto/sha256"
	"encoding/base64"
	"encoding/json"
	"errors"
	"fmt"
	"math/big"
	"net/http"
	"strings"
	"sync"
	"time"
)

// supabaseAuth verifies Supabase access tokens with the project's public
// signing keys (JWKS). Only asymmetric algorithms are accepted, so the
// server never holds a secret that could mint tokens.
type supabaseAuth struct {
	issuer   string // https://<ref>.supabase.co/auth/v1
	jwksURL  string
	client   *http.Client
	now      func() time.Time
	mu       sync.Mutex
	keys     map[string]crypto.PublicKey
	fetched  time.Time
	cacheTTL time.Duration
}

func newSupabaseAuth(projectURL string, client *http.Client) *supabaseAuth {
	base := strings.TrimRight(projectURL, "/") + "/auth/v1"
	return &supabaseAuth{
		issuer: base, jwksURL: base + "/.well-known/jwks.json",
		client: client, now: time.Now, cacheTTL: 10 * time.Minute,
	}
}

var errToken = errors.New("token inválido")

type jwtHeader struct {
	Alg string `json:"alg"`
	Kid string `json:"kid"`
}

type jwtClaims struct {
	Sub  string          `json:"sub"`
	Iss  string          `json:"iss"`
	Aud  json.RawMessage `json:"aud"`
	Exp  int64           `json:"exp"`
	Nbf  int64           `json:"nbf"`
	Role string          `json:"role"`
}

// verify returns the user ID (sub) of a valid, unexpired user token.
func (a *supabaseAuth) verify(ctx context.Context, token string) (string, error) {
	parts := strings.Split(token, ".")
	if len(parts) != 3 {
		return "", errToken
	}
	var h jwtHeader
	if err := decodeSegment(parts[0], &h); err != nil {
		return "", errToken
	}
	if h.Alg != "ES256" && h.Alg != "RS256" {
		return "", fmt.Errorf("%w: algoritmo %q", errToken, h.Alg)
	}
	key, err := a.key(ctx, h.Kid)
	if err != nil {
		return "", err
	}
	sig, err := base64.RawURLEncoding.DecodeString(parts[2])
	if err != nil {
		return "", errToken
	}
	digest := sha256.Sum256([]byte(parts[0] + "." + parts[1]))
	if !verifySignature(h.Alg, key, digest[:], sig) {
		return "", errToken
	}
	var c jwtClaims
	if err := decodeSegment(parts[1], &c); err != nil {
		return "", errToken
	}
	now := a.now().Unix()
	const leeway = 30
	switch {
	case c.Iss != a.issuer:
		return "", fmt.Errorf("%w: emisor", errToken)
	case !hasAudience(c.Aud, "authenticated") || c.Role != "authenticated":
		return "", fmt.Errorf("%w: audiencia", errToken)
	case c.Exp == 0 || now > c.Exp+leeway:
		return "", fmt.Errorf("%w: vencido", errToken)
	case c.Nbf != 0 && now+leeway < c.Nbf:
		return "", fmt.Errorf("%w: todavía no válido", errToken)
	case !uuidFormat(c.Sub):
		return "", fmt.Errorf("%w: usuario", errToken)
	}
	return c.Sub, nil
}

func verifySignature(alg string, key crypto.PublicKey, digest, sig []byte) bool {
	switch k := key.(type) {
	case *ecdsa.PublicKey:
		if alg != "ES256" || len(sig) != 64 {
			return false
		}
		r, s := new(big.Int).SetBytes(sig[:32]), new(big.Int).SetBytes(sig[32:])
		return ecdsa.Verify(k, digest, r, s)
	case *rsa.PublicKey:
		return alg == "RS256" && rsa.VerifyPKCS1v15(k, crypto.SHA256, digest, sig) == nil
	}
	return false
}

// key looks up a signing key, refetching the JWKS when it is stale or the
// kid is unknown (key rotation). Refetches are limited to one per minute.
func (a *supabaseAuth) key(ctx context.Context, kid string) (crypto.PublicKey, error) {
	a.mu.Lock()
	defer a.mu.Unlock()
	k, ok := a.keys[kid]
	age := a.now().Sub(a.fetched)
	if ok && age < a.cacheTTL {
		return k, nil
	}
	if a.keys == nil || age > time.Minute {
		keys, err := a.fetch(ctx)
		if err != nil {
			if ok { // keep serving a known key if Supabase is briefly unreachable
				return k, nil
			}
			return nil, fmt.Errorf("leer claves de Supabase: %w", err)
		}
		a.keys, a.fetched = keys, a.now()
		k, ok = keys[kid]
	}
	if !ok {
		return nil, fmt.Errorf("%w: clave desconocida", errToken)
	}
	return k, nil
}

type jwk struct {
	Kty string `json:"kty"`
	Kid string `json:"kid"`
	Crv string `json:"crv"`
	X   string `json:"x"`
	Y   string `json:"y"`
	N   string `json:"n"`
	E   string `json:"e"`
}

func (a *supabaseAuth) fetch(ctx context.Context) (map[string]crypto.PublicKey, error) {
	req, err := http.NewRequestWithContext(ctx, "GET", a.jwksURL, nil)
	if err != nil {
		return nil, err
	}
	res, err := a.client.Do(req)
	if err != nil {
		return nil, err
	}
	defer res.Body.Close()
	if res.StatusCode != 200 {
		return nil, fmt.Errorf("JWKS: estado %d", res.StatusCode)
	}
	var set struct {
		Keys []jwk `json:"keys"`
	}
	if err := json.NewDecoder(http.MaxBytesReader(nil, res.Body, 1<<16)).Decode(&set); err != nil {
		return nil, err
	}
	keys := map[string]crypto.PublicKey{}
	for _, k := range set.Keys {
		if pub, err := k.publicKey(); err == nil {
			keys[k.Kid] = pub
		}
	}
	return keys, nil
}

func (k jwk) publicKey() (crypto.PublicKey, error) {
	b := func(s string) ([]byte, error) { return base64.RawURLEncoding.DecodeString(s) }
	switch k.Kty {
	case "EC":
		if k.Crv != "P-256" {
			return nil, errors.New("curva no soportada")
		}
		x, err1 := b(k.X)
		y, err2 := b(k.Y)
		if err1 != nil || err2 != nil || len(x) != 32 || len(y) != 32 {
			return nil, errors.New("clave EC inválida")
		}
		raw := append([]byte{4}, append(x, y...)...)
		return ecdsa.ParseUncompressedPublicKey(elliptic.P256(), raw)
	case "RSA":
		n, err1 := b(k.N)
		e, err2 := b(k.E)
		if err1 != nil || err2 != nil || len(n) < 256 {
			return nil, errors.New("clave RSA inválida")
		}
		return &rsa.PublicKey{N: new(big.Int).SetBytes(n), E: int(new(big.Int).SetBytes(e).Int64())}, nil
	}
	return nil, errors.New("tipo de clave no soportado")
}

func decodeSegment(seg string, v any) error {
	raw, err := base64.RawURLEncoding.DecodeString(seg)
	if err != nil {
		return err
	}
	return json.Unmarshal(raw, v)
}

func hasAudience(raw json.RawMessage, want string) bool {
	var one string
	if json.Unmarshal(raw, &one) == nil {
		return one == want
	}
	var many []string
	if json.Unmarshal(raw, &many) == nil {
		for _, a := range many {
			if a == want {
				return true
			}
		}
	}
	return false
}

func uuidFormat(s string) bool {
	if len(s) != 36 {
		return false
	}
	for i, c := range s {
		switch i {
		case 8, 13, 18, 23:
			if c != '-' {
				return false
			}
		default:
			if !strings.ContainsRune("0123456789abcdef", c) {
				return false
			}
		}
	}
	return true
}

// deleteSupabaseUser removes the auth user with the project's secret key.
// The diary row goes with it through ON DELETE CASCADE.
func deleteSupabaseUser(ctx context.Context, client *http.Client, projectURL, secretKey, user string) error {
	url := strings.TrimRight(projectURL, "/") + "/auth/v1/admin/users/" + user
	req, err := http.NewRequestWithContext(ctx, "DELETE", url, nil)
	if err != nil {
		return err
	}
	req.Header.Set("apikey", secretKey)
	// New sb_secret_ keys are not JWTs and go only in apikey; the legacy
	// service_role key is a JWT and is also sent as a bearer token.
	if !strings.HasPrefix(secretKey, "sb_secret_") {
		req.Header.Set("Authorization", "Bearer "+secretKey)
	}
	res, err := client.Do(req)
	if err != nil {
		return err
	}
	defer res.Body.Close()
	if res.StatusCode != 200 && res.StatusCode != 204 && res.StatusCode != 404 {
		return fmt.Errorf("borrar usuario: estado %d", res.StatusCode)
	}
	return nil
}
