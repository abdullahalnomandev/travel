
#!/bin/bash

set -e

cd /var/www/nordova/frontend

echo "Updating frontend..."

git fetch origin
git reset --hard origin/main

pnpm install --frozen-lockfile
pnpm build

pm2 restart nordova-frontend

echo "Frontend deployment completed."