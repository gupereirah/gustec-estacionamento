// Tipagem do binding D1 disponível em event.platform.env
declare global {
  namespace App {
    interface Platform {
      env: {
        DB: D1Database;
      };
    }
  }
}

export {};
