from alembic import context
from sqlalchemy import create_engine
from pathlib import Path
from app.infrastructure.config import Settings
from app.adapters.outbound.persistence import metadata
url=Settings().database_url
if context.is_offline_mode():
    context.configure(url=url,target_metadata=metadata,literal_binds=True)
    with context.begin_transaction(): context.run_migrations()
else:
    if url.startswith('sqlite:///') and ':memory:' not in url:
        Path(url.removeprefix('sqlite:///')).parent.mkdir(parents=True,exist_ok=True)
    engine=create_engine(url)
    with engine.connect() as connection:
        context.configure(connection=connection,target_metadata=metadata)
        with context.begin_transaction(): context.run_migrations()
    engine.dispose()
