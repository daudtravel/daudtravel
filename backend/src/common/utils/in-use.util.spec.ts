import { ConflictException } from '@nestjs/common';
import { assertNotInUse } from './in-use.util';

describe('assertNotInUse', () => {
  it('lets a record nobody points to go', () => {
    expect(() => assertNotInUse({ bookings: 0, vehicles: 0 })).not.toThrow();
  });

  it('refuses one that is used anywhere, and says where', () => {
    expect.assertions(2);
    try {
      assertNotInUse({ bookings: 2, vehicles: 0 });
    } catch (error) {
      expect(error).toBeInstanceOf(ConflictException);
      expect((error as ConflictException).getResponse()).toEqual({
        message: 'IN_USE',
        counts: { bookings: 2, vehicles: 0 },
      });
    }
  });
});
