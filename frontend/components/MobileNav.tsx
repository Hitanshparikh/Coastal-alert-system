import React from 'react';
import { Menu, X } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface MobileNavProps {
  isOpen: boolean;
  onToggle: () => void;
}

export default function MobileNav({ isOpen, onToggle }: MobileNavProps) {
  return (
    <>
      <Button
        className="mobile-nav-button lg:hidden"
        onClick={onToggle}
        variant="ghost"
        size="sm"
      >
        {isOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
      </Button>
      
      {isOpen && (
        <div className="mobile-overlay lg:hidden" onClick={onToggle} />
      )}
    </>
  );
}
