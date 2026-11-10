CREATE TABLE app.runs (
 id uuid PRIMARY KEY,
 created_at timestamptz NOT NULL DEFAULT now(),
 client_id text NOT NULL,
 ending_id text NOT NULL,
 day text NOT NULL,
 daily boolean NOT NULL DEFAULT false
);
CREATE TABLE app.ending_stats (
 key text PRIMARY KEY,
 scope text NOT NULL,
 ending_id text NOT NULL,
 count integer NOT NULL DEFAULT 0
);
CREATE INDEX ending_stats_scope_idx ON app.ending_stats (scope);
CREATE TABLE app.desk_messages (
 id uuid PRIMARY KEY,
 created_at timestamptz NOT NULL DEFAULT now(),
 bucket integer NOT NULL,
 template_id integer NOT NULL,
 words text NOT NULL,
 major_id text NOT NULL,
 ending_id text NOT NULL,
 likes integer NOT NULL DEFAULT 0
);
CREATE INDEX desk_messages_bucket_idx ON app.desk_messages (bucket, created_at);
CREATE TABLE app.ai_usage (
 key text PRIMARY KEY,
 count integer NOT NULL DEFAULT 0
);
