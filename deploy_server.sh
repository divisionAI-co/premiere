#!/bin/bash

# Source the configuration file
# deploy_config.sh
REMOTE_USER="root"
REMOTE_HOST="77.237.242.100"
REMOTE_PORT="22"  # Default is 22, change if needed

# Define the directories
PREMIERE_DIR="/home/premiere"
CLIENT_DIR="$PREMIERE_DIR/cargo-logistics-client"
SERVER_DIR="$PREMIERE_DIR/server"

# Define the remote commands
REMOTE_COMMANDS="
  cd $PREMIERE_DIR || { echo 'Failed to navigate to $PREMIERE_DIR'; exit 1; }
  git restore . || { echo 'Git restore failed'; exit 1; }
  git pull || { echo 'Git pull failed'; exit 1; }
  cd $CLIENT_DIR || { echo 'Failed to navigate to $CLIENT_DIR'; exit 1; }
  npm install || { echo 'Npm install failed in $CLIENT_DIR'; exit 1; }
  npm run build || { echo 'Npm run build failed in $CLIENT_DIR'; exit 1; }
  cd $SERVER_DIR || { echo 'Failed to navigate to $SERVER_DIR'; exit 1; }
  npm install || { echo 'Npm install failed in $SERVER_DIR'; exit 1; }
  npx prisma generate || { echo 'Npx prisma generate failed in $SERVER_DIR'; exit 1; }
  npm run migrate || { echo 'Npm run migrate failed in $SERVER_DIR'; exit 1; }
  npm run build || { echo 'Npm run build failed in $SERVER_DIR'; exit 1; }
  pm2 restart premiere || { echo 'Pm2 restart premiere failed'; exit 1; }
  echo 'Deployment pipeline executed successfully!'
"

# Execute the commands on the remote server
ssh -p $REMOTE_PORT $REMOTE_USER@$REMOTE_HOST "$REMOTE_COMMANDS"
