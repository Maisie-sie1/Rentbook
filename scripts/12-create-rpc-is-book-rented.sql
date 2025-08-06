CREATE OR REPLACE FUNCTION is_book_rented(p_book_id UUID)
RETURNS BOOLEAN AS $$
DECLARE
  is_rented BOOLEAN;
BEGIN
  SELECT EXISTS (
    SELECT 1
    FROM public.rentals
    WHERE book_id = p_book_id AND status != 'returned'
  ) INTO is_rented;
  
  RETURN is_rented;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
