cd /home/joaquim_ataides/projetos/_worktrees/Promo_Brindes_V1/suite-main
export VITE_SITE_SUPABASE_URL=https://xlzmclcjdncjfdrjxclt.supabase.co
export VITE_SITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_playwright_test
export VITE_CUSTOMER_ADJUSTMENTS_ENABLED=true
export VITE_QUOTE_DECISION_GROUPS_ENABLED=true
export VITE_PERSISTENT_SHARED_SELECTIONS_ENABLED=true
export VITE_QUOTE_REQUEST_ENDPOINT=/api/quote-requests
export VITE_CATALOGO_CONTINUO=on
export VITE_IDEAS_AI=true
export VITE_QUIZ_V2=on
export VITE_TRENDS_FEED=true
export VITE_SWIPE=on
npm run build > /tmp/buildmain2.log 2>&1
echo "build exit $?" >> /tmp/buildmain2.log
npx vite preview --host 127.0.0.1 --port 4180 > /tmp/prevmain2.log 2>&1
