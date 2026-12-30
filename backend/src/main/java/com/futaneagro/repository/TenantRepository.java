package com.futaneagro.repository;

import com.futaneagro.entity.Tenant;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface TenantRepository extends JpaRepository<Tenant, String> {
    List<Tenant> findByIsActiveTrueOrderByCreatedAtDesc();
    Optional<Tenant> findByIdAndIsActiveTrue(String id);
    Optional<Tenant> findBySlug(String slug);
    boolean existsBySlugIgnoreCase(String slug);
    long countByIsActiveTrue();
}
