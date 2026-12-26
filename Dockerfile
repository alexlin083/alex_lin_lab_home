# 與 helpdesk 的 web 使用相同的基底，主機上可以共用 image 層
FROM caddy:2-alpine
COPY Caddyfile /etc/caddy/Caddyfile
COPY site /srv
# 部署版本：由 deploy/hd build 傳入，寫成 version.json 供頁尾與部署檢查使用；值只允許英數與 . _ / -
ARG GIT_TAG=""
ARG GIT_COMMIT=""
ARG GIT_BRANCH=""
LABEL GIT_TAG="${GIT_TAG}" GIT_COMMIT="${GIT_COMMIT}" GIT_BRANCH="${GIT_BRANCH}"
RUN set -eu; \
    for value in "$GIT_TAG" "$GIT_COMMIT"; do \
      case "$value" in *[!A-Za-z0-9._/-]*) echo "版本參數含不允許的字元：$value" >&2; exit 1;; esac; \
    done; \
    if [ -n "$GIT_TAG" ]; then printf '{"version":"%s","commit":"%s"}\n' "$GIT_TAG" "$GIT_COMMIT" > /srv/assets/version.json; fi; \
    chmod -R a+rX /srv /etc/caddy; \
    caddy validate --config /etc/caddy/Caddyfile --adapter caddyfile
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=5s --start-period=5s --retries=3 \
  CMD ["wget", "-q", "-O", "/dev/null", "http://127.0.0.1:8080/"]
