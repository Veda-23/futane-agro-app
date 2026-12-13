package com.futaneagro.repository;

import com.futaneagro.entity.PaperFormRegistry;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface PaperFormRegistryRepository extends JpaRepository<PaperFormRegistry, String> {
    Optional<PaperFormRegistry> findByModuleNameAndPaperFormNo(String moduleName, String paperFormNo);
    List<PaperFormRegistry> findByModuleNameOrderByPaperFormNoAsc(String moduleName);
    List<PaperFormRegistry> findAllByOrderByEntryDateDesc();
}
