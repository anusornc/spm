-- FTS5 trigram index for Thai/English substring search.
-- Triggers keep it in sync so every write path (upload, edit, admin) is covered.
CREATE VIRTUAL TABLE projects_fts USING fts5(
  title_th,
  title_en,
  abstract,
  keywords,
  authors,
  project_id UNINDEXED,
  tokenize='trigram'
);
--> statement-breakpoint
INSERT INTO projects_fts (project_id, title_th, title_en, abstract, keywords, authors)
SELECT p.id, p.title_th, coalesce(p.title_en, ''), p.abstract, p.keywords,
  coalesce((SELECT group_concat(name, ' ') FROM (SELECT a.name FROM project_authors a WHERE a.project_id = p.id ORDER BY a.position)), '')
FROM projects p;
--> statement-breakpoint
CREATE TRIGGER projects_fts_insert AFTER INSERT ON projects BEGIN
  INSERT INTO projects_fts (project_id, title_th, title_en, abstract, keywords, authors)
  VALUES (new.id, new.title_th, coalesce(new.title_en, ''), new.abstract, new.keywords, '');
END;
--> statement-breakpoint
CREATE TRIGGER projects_fts_update AFTER UPDATE ON projects BEGIN
  UPDATE projects_fts
  SET title_th = new.title_th, title_en = coalesce(new.title_en, ''), abstract = new.abstract, keywords = new.keywords
  WHERE project_id = new.id;
END;
--> statement-breakpoint
CREATE TRIGGER projects_fts_delete AFTER DELETE ON projects BEGIN
  DELETE FROM projects_fts WHERE project_id = old.id;
END;
--> statement-breakpoint
CREATE TRIGGER project_authors_fts_insert AFTER INSERT ON project_authors BEGIN
  UPDATE projects_fts SET authors = coalesce((SELECT group_concat(name, ' ') FROM (SELECT a.name FROM project_authors a WHERE a.project_id = new.project_id ORDER BY a.position)), '')
  WHERE project_id = new.project_id;
END;
--> statement-breakpoint
CREATE TRIGGER project_authors_fts_update AFTER UPDATE ON project_authors BEGIN
  UPDATE projects_fts SET authors = coalesce((SELECT group_concat(name, ' ') FROM (SELECT a.name FROM project_authors a WHERE a.project_id = new.project_id ORDER BY a.position)), '')
  WHERE project_id = new.project_id;
END;
--> statement-breakpoint
CREATE TRIGGER project_authors_fts_delete AFTER DELETE ON project_authors BEGIN
  UPDATE projects_fts SET authors = coalesce((SELECT group_concat(name, ' ') FROM (SELECT a.name FROM project_authors a WHERE a.project_id = old.project_id ORDER BY a.position)), '')
  WHERE project_id = old.project_id;
END;