package com.futaneagro.repository;

import com.futaneagro.entity.BomItem;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface BomRepository extends JpaRepository<BomItem, String> {
    List<BomItem> findByCrateTypeIgnoreCase(String crateType);
}
