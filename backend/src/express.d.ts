declare namespace Express {
  interface Request {
    user: {
      id: string;
      name: string;
      surname: string;
      email: string;
      phone: string;
      address: string;
      role: 'admin' | 'customer';
    };
  }
}
