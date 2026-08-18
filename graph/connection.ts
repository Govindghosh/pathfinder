import neo4j, { Driver, Session } from "neo4j-driver";

let driver: Driver | undefined;

function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing required environment variable: ${name}`);
  return value;
}

export function getDriver(): Driver {
  if (!driver) {
    driver = neo4j.driver(
      required("COGNODB_URI"),
      neo4j.auth.basic(process.env.COGNODB_USERNAME ?? "cognodb", required("COGNODB_PASSWORD")),
      {
        maxConnectionPoolSize: 20,
        connectionAcquisitionTimeout: 8_000,
        maxTransactionRetryTime: 5_000,
      }
    );
  }
  return driver;
}

export async function withSession<T>(work: (session: Session) => Promise<T>): Promise<T> {
  const session = getDriver().session({ defaultAccessMode: neo4j.session.READ });
  try { return await work(session); } finally { await session.close(); }
}

export async function withWriteSession<T>(work: (session: Session) => Promise<T>): Promise<T> {
  const session = getDriver().session({ defaultAccessMode: neo4j.session.WRITE });
  try { return await work(session); } finally { await session.close(); }
}

export async function verifyConnection(): Promise<void> { await getDriver().verifyConnectivity(); }
export async function closeDriver(): Promise<void> { if (driver) { await driver.close(); driver = undefined; } }
