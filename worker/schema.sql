CREATE TABLE service_config (
  name TEXT PRIMARY KEY NOT NULL,
  iv TEXT NOT NULL,
  payload TEXT NOT NULL
);
--> statement-breakpoint
CREATE TABLE login_counts (
  name TEXT PRIMARY KEY NOT NULL,
  period INTEGER NOT NULL,
  attempts INTEGER NOT NULL
);
