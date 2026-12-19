# Development image for the frontend. The source is not copied in: docker-compose.yml mounts it.
FROM node:24-alpine

# The container runs as the host user, who has no home directory here.
ENV HOME=/tmp npm_config_cache=/tmp/.npm npm_config_update_notifier=false

COPY --chmod=755 entrypoint.sh /usr/local/bin/frontend-entrypoint
WORKDIR /app
ENTRYPOINT ["frontend-entrypoint"]
CMD ["npm", "run", "dev", "--", "--host"]
