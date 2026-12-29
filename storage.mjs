// Both drivers implement rows(sql, ...params). Any replica can handle an authenticated request.
import {mkdirSync} from 'node:fs'
import {dirname} from 'node:path'

const schema=[
  'CREATE TABLE IF NOT EXISTS learners (id TEXT PRIMARY KEY, username TEXT UNIQUE NOT NULL, password TEXT NOT NULL, state TEXT NOT NULL, version INTEGER NOT NULL DEFAULT 1)',
  'CREATE TABLE IF NOT EXISTS sessions (token TEXT PRIMARY KEY, learner TEXT NOT NULL REFERENCES learners(id) ON DELETE CASCADE, expires BIGINT NOT NULL)',
  'CREATE INDEX IF NOT EXISTS session_expiry ON sessions(expires)',
  'CREATE TABLE IF NOT EXISTS quotas (bucket TEXT PRIMARY KEY, used INTEGER NOT NULL, expires BIGINT NOT NULL)',
  'CREATE INDEX IF NOT EXISTS quota_expiry ON quotas(expires)'
]
export async function storage({url=process.env.DATABASE_URL, path=process.env.DATABASE_FILE||'data/lingobeat.sqlite'}={}){
  let rows,close
  if(url){
    const {Pool}=await import('pg')
    const pool=new Pool({connectionString:url,max:8,connectionTimeoutMillis:5000,idleTimeoutMillis:15000})
    pool.on('error',()=>console.error('Database pool connection interrupted'))
    rows=async(sql,...values)=>(await pool.query(sql,values)).rows
    close=()=>pool.end()
  } else {
    const {DatabaseSync}=await import('node:sqlite')
    if(path!==':memory:')mkdirSync(dirname(path),{recursive:true,mode:0o700})
    const db=new DatabaseSync(path)
    db.exec('PRAGMA foreign_keys=ON; PRAGMA journal_mode=WAL; PRAGMA busy_timeout=4000')
    rows=async(sql,...values)=>{
      const ordered=[]
      const statement=sql.replace(/\$(\d+)/g,(_,n)=>{ordered.push(values[Number(n)-1]);return '?'})
      return db.prepare(statement).all(...ordered)
    }
    close=()=>db.close()
  }
  for(const sql of schema)await rows(sql)
  return {
    close,
    async limit(key,max,interval){
      const now=Date.now(),bucket=Math.floor(now/interval)
      const [row]=await rows('INSERT INTO quotas (bucket,used,expires) VALUES ($1,1,$2) ON CONFLICT(bucket) DO UPDATE SET used=quotas.used+1 RETURNING used',key+'-'+bucket,(bucket+1)*interval)
      return row.used<=max
    },
    async clean(){
      await rows('DELETE FROM sessions WHERE expires<$1',Date.now())
      await rows('DELETE FROM quotas WHERE expires<$1',Date.now())
    },
    async create(id,name,hash,state){
      return (await rows('INSERT INTO learners (id,username,password,state) VALUES ($1,$2,$3,$4) ON CONFLICT(username) DO NOTHING RETURNING id,username,state,version',id,name,hash,JSON.stringify(state)))[0]
    },
    async user(name){return (await rows('SELECT * FROM learners WHERE username=$1',name))[0]},
    async session(token){
      return (await rows('SELECT l.id,l.username,l.version,l.state FROM learners l JOIN sessions s ON l.id=s.learner WHERE s.token=$1 AND s.expires>$2',token,Date.now()))[0]
    },
    async issue(id,hash,expires){await rows('INSERT INTO sessions(token,learner,expires) VALUES ($1,$2,$3)',hash,id,expires)},
    async revoke(hash){await rows('DELETE FROM sessions WHERE token=$1',hash)},
    async write(id,version,state){
      return (await rows('UPDATE learners SET state=$1,version=version+1 WHERE id=$2 AND version=$3 RETURNING version',JSON.stringify(state),id,version))[0]
    }
  }
}
