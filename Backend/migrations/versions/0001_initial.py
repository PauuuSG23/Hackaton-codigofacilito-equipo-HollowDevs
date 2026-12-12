from alembic import op
from sqlalchemy import Column, String, Integer, Text, inspect
revision='0001'
down_revision=None
branch_labels=None
depends_on=None

def upgrade():
    # Allows stamping a fresh development DB that was bootstrapped by create_all.
    if not op.get_context().as_sql and inspect(op.get_bind()).has_table('resources'):
        return
    op.create_table('resources',Column('owner',String(64),primary_key=True),Column('kind',String(64),primary_key=True),Column('id',String(64),primary_key=True),Column('version',Integer,nullable=False),Column('payload',Text,nullable=False))

def downgrade():
    op.drop_table('resources')
