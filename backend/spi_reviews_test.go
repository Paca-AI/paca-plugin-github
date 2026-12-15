package main

import (
	"net/url"
	"testing"

	plugin "github.com/Paca-AI/plugin-sdk-go"
	gp "github.com/Paca-AI/plugin-sdk-go/gitprovider"
)

func TestListReviewsMapsGitHubReviews(t *testing.T) {
	p, g, _ := seededProvider(t)
	fetch = func(method, rawURL string, headers map[string]string, body string) (*plugin.FetchResponse, error) {
		u, err := url.Parse(rawURL)
		if err != nil {
			t.Fatal(err)
		}
		if u.Path != "/repos/acme/web/pulls/7/reviews" {
			return g.fetch(method, rawURL, headers, body)
		}
		if method != "GET" || u.Query().Get("per_page") != "100" || u.Query().Get("page") != "1" {
			t.Fatalf("unexpected request: %s %s", method, rawURL)
		}
		return resp(200, []map[string]any{{
			"id": 42, "body": "Two findings, both in this body.", "state": "CHANGES_REQUESTED",
			"html_url": "https://github.com/acme/web/pulls/7#pullrequestreview-42", "commit_id": "abc123",
			"submitted_at": "2026-12-15T10:00:00Z",
			"user":         map[string]any{"login": "review-bot", "type": "Bot"},
		}})
	}
	page, err := p.ListReviews(bg, gp.PagedCRRequest{Target: webTarget(), Number: "7"})
	if err != nil {
		t.Fatal(err)
	}
	if len(page.Items) != 1 || page.NextCursor != "" {
		t.Fatalf("page: %+v", page)
	}
	r := page.Items[0]
	if r.ID != "42" || r.Author != "review-bot" || r.AuthorKind != gp.ActorBot || r.State != "changes_requested" ||
		r.Body != "Two findings, both in this body." || r.CommitSHA != "abc123" ||
		r.URL != "https://github.com/acme/web/pulls/7#pullrequestreview-42" || r.SubmittedAt.IsZero() {
		t.Fatalf("review fields: %+v", r)
	}
	if _, err := p.ListReviews(bg, gp.PagedCRRequest{Target: webTarget(), Number: "7", Cursor: "bogus"}); err == nil {
		t.Fatal("invalid cursor must error")
	}
}
