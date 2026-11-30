#!/bin/bash

set -e

cd /var/www/nordova/backend

echo "Updating API..."

git fetch origin
git reset --hard origin/main

composer install --no-dev --optimize-autoloader

php artisan migrate --force
php artisan optimize

sudo supervisorctl restart nordova-worker:*

echo "API deployment completed."

