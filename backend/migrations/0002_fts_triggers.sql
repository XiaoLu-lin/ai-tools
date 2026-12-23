CREATE VIRTUAL TABLE articles_fts USING fts5(
  title,
  summary,
  content,
  content='articles',
  content_rowid='rowid',
  tokenize='trigram'
);

CREATE TRIGGER trg_articles_ai AFTER INSERT ON articles BEGIN
  INSERT INTO articles_fts(rowid, title, summary, content)
  VALUES (new.rowid, new.title, new.summary, new.content);
END;

CREATE TRIGGER trg_articles_ad AFTER DELETE ON articles BEGIN
  INSERT INTO articles_fts(articles_fts, rowid, title, summary, content)
  VALUES ('delete', old.rowid, old.title, old.summary, old.content);
END;

CREATE TRIGGER trg_articles_au AFTER UPDATE ON articles BEGIN
  INSERT INTO articles_fts(articles_fts, rowid, title, summary, content)
  VALUES ('delete', old.rowid, old.title, old.summary, old.content);
  INSERT INTO articles_fts(rowid, title, summary, content)
  VALUES (new.rowid, new.title, new.summary, new.content);
END;

INSERT INTO articles_fts(articles_fts) VALUES ('rebuild');
