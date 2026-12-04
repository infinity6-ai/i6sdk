package sdkdocsservice

import (
	"context"
	"os"
	"path/filepath"
	"sync"

	"github.com/infinity6-ai/gox/commonz/configz"
	"github.com/infinity6-ai/gox/commonz/pathz"
	"github.com/infinity6-ai/gox/httpz/httpzrequest"
	"github.com/infinity6-ai/gox/httpz/httpzserver"
	"github.com/infinity6-ai/gox/httpz/httpzserver/httpzserverdisk"
	"github.com/infinity6-ai/gox/httpz/httpzserver/httpzserverstatic"
	"github.com/infinity6-ai/i6sdk/sdkdocs/internal/stzfiles"
)

var I6_SDK_DOCS_SERVER_LOCAL_ADDRESS = configz.Create("I6_SDK_DOCS_SERVER_LOCAL_ADDRESS", "127.0.0.1:8044")

type Options struct {
	Context      context.Context
	LocalAddress string
}

type Server struct {
	server    *httpzserver.Server
	started   bool
	done      chan struct{}
	closeOnce sync.Once
}

func findBaseDir() string {
	dir, err := os.Getwd()
	if err != nil {
		return "."
	}
	for {
		if _, err := os.Stat(filepath.Join(dir, "src", "site")); err == nil {
			return dir
		}
		parent := filepath.Dir(dir)
		if parent == dir {
			break
		}
		dir = parent
	}
	return "."
}

func Listen(opts Options) *Server {
	ctx := opts.Context
	if ctx == nil {
		ctx = context.Background()
	}
	addr := opts.LocalAddress
	if addr == "" {
		addr, _ = I6_SDK_DOCS_SERVER_LOCAL_ADDRESS.Get(ctx)
		if addr == "" {
			addr = "127.0.0.1:8044"
		}
	}

	srv := httpzserver.New(ctx, httpzserver.Options{
		LocalAddress: addr,
	})

	basePath := pathz.MustParse(filepath.Join(findBaseDir(), "src"))

	srv.AddHandler("GET", "/site/*", httpzserverstatic.Handler(stzfiles.Name, httpzserverstatic.Options{
		Prefix: "/site",
	}))

	srv.AddHandler("GET", "/src/*", httpzserverdisk.Handler(httpzserverdisk.Options{
		Base:   basePath,
		Prefix: "/src",
	}))

	srv.AddHandler("GET", "/", func(ctx context.Context, resp httpzserver.Resp, req *httpzrequest.Req, params map[string]string) {
		resp.Redirect(nil, "/src/site/index.html")
	})

	srv.Listen()

	s := &Server{
		server: srv,
		done:   make(chan struct{}),
	}

	if ctx.Done() != nil {
		go func() {
			<-ctx.Done()
			s.Stop()
		}()
	}

	return s
}

func (s *Server) Start() {
	if s.started {
		return
	}
	s.started = true
	s.server.Start()
}

func (s *Server) Stop() {
	s.closeOnce.Do(func() {
		_ = s.server.Close()
		close(s.done)
	})
}

func (s *Server) Address() string {
	return s.server.Addr().String()
}

func (s *Server) Base() string {
	return s.server.Base().String()
}

func (s *Server) Serve() {
	if s.started {
		<-s.done
		return
	}
	s.started = true
	defer s.Stop()
	s.server.Serve()
}

func (s *Server) Server() *httpzserver.Server {
	return s.server
}

func Start(opts Options) *Server {
	s := Listen(opts)
	s.Start()
	return s
}
