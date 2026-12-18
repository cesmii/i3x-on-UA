# i3X over OPC UA in one container: the OPC UA plant (:4840), the cesmii gateway (:8081), the uns server (:8083)
# and the front door (:8084). The i3x2ua gateway is a separate, unmodified upstream container: see compose.yaml.
#
#   docker compose up --build        (recommended: includes i3x2ua)
#   docker build -t i3x-on-ua . && docker run --rm -p 8084:8084 -p 4840:4840 i3x-on-ua    (without i3x2ua)
FROM node:24-bookworm-slim

WORKDIR /app
ENV NODE_ENV=development \
    npm_config_update_notifier=false

# dependencies first, so editing source doesn't reinstall them
COPY package.json package-lock.json tsconfig.base.json ./
COPY factory/package.json factory/
COPY server/package.json server/
COPY gateway/package.json gateway/
COPY compare/package.json compare/
COPY uns/package.json uns/
RUN npm ci --no-audit --no-fund && npm cache clean --force

COPY . .
# the plant NodeSets are committed; regenerate only if a build context lacks them
RUN test -f nodesets/factory/BeverageFactory.NodeSet2.xml -a -f nodesets/factory/ISA95Operations.NodeSet2.xml \
    || npm run --silent generate -w factory

# OPC UA endpoints advertise this name too, so sibling containers (i3x2ua) can connect as opc.tcp://i3x:4840
ENV OPCUA_HOSTNAME=i3x
EXPOSE 8084 4840
# same as ./start.sh's last step: the launcher in-process (no npm/tsx wrappers), so SIGTERM stops everything cleanly
CMD ["node", "--import", "tsx", "compare/src/launch.ts", "up"]
